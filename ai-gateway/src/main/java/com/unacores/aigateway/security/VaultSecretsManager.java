package com.unacores.aigateway.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Production SecretsManager backed by HashiCorp Vault's KV v2 secrets engine.
 *
 * Active profiles: "prod" and "vault".
 * This bean is NEVER instantiated in the default or "dev"/"test" profiles —
 * InMemorySecretsManager takes over there.
 *
 * ## Configuration (required in non-dev environments)
 *
 * Set these environment variables before starting ai-gateway:
 *
 *   VAULT_ADDR        — Full Vault address, e.g. https://vault.internal.yourdomain.com:8200
 *   VAULT_TOKEN       — A Vault token with read/write/delete on the configured mount path.
 *                       In production, prefer AppRole or Kubernetes auth and rotate this token.
 *   VAULT_MOUNT_PATH  — KV v2 mount path (default: "secret"). Secrets are stored under
 *                       {mount}/data/ai-gateway/{secretRef}.
 *
 * ## To wire a different secrets backend
 *
 * Implement SecretsManager with a new class annotated @Component @Profile("prod")
 * (replacing or alongside this one) and update the Vault-specific env-var documentation
 * above to match. Options:
 *   - AWS Secrets Manager: inject software.amazon.awssdk:secretsmanager and call
 *     SecretsManagerClient.createSecret / getSecretValue / deleteSecret.
 *   - GCP Secret Manager: inject com.google.cloud:google-cloud-secretmanager and call
 *     SecretManagerServiceClient equivalents.
 *   - Azure Key Vault: inject com.azure:azure-security-keyvault-secrets.
 *
 * The SecretsManager interface is the only contract this service depends on — swapping
 * backends requires no changes outside this class.
 */
@Component
@Profile("prod | vault")
public class VaultSecretsManager implements SecretsManager {

    private static final Logger log = LoggerFactory.getLogger(VaultSecretsManager.class);

    /** KV v2 path template: {addr}/v1/{mount}/data/ai-gateway/{ref} */
    private static final String DATA_PATH_TEMPLATE = "%s/v1/%s/data/ai-gateway/%s";

    /** KV v2 metadata path template — used for permanent deletion. */
    private static final String META_PATH_TEMPLATE = "%s/v1/%s/metadata/ai-gateway/%s";

    private final String vaultAddr;
    private final String vaultToken;
    private final String mountPath;
    private final WebClient webClient;

    public VaultSecretsManager(
            @Value("${VAULT_ADDR:}") String vaultAddr,
            @Value("${VAULT_TOKEN:}") String vaultToken,
            @Value("${VAULT_MOUNT_PATH:secret}") String mountPath,
            WebClient.Builder webClientBuilder
    ) {
        this.vaultAddr = vaultAddr;
        this.vaultToken = vaultToken;
        this.mountPath = mountPath;
        // A dedicated client so timeout and base-url settings don't bleed across to
        // provider adapter clients that come from the same builder elsewhere.
        this.webClient = webClientBuilder.build();
    }

    @PostConstruct
    public void validateConfiguration() {
        if (vaultAddr.isBlank()) {
            throw new IllegalStateException(
                "VaultSecretsManager is active (profile: prod/vault) but VAULT_ADDR is not set. "
                + "Set VAULT_ADDR to the full Vault address, e.g. https://vault.internal.yourdomain.com:8200"
            );
        }
        if (vaultToken.isBlank()) {
            throw new IllegalStateException(
                "VaultSecretsManager is active (profile: prod/vault) but VAULT_TOKEN is not set. "
                + "Set VAULT_TOKEN to a Vault token with read/write/delete on "
                + mountPath + "/data/ai-gateway/*"
            );
        }
        log.info("VaultSecretsManager active — addr={}, mount={}", vaultAddr, mountPath);
    }

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void store(String secretRef, String secretValue) {
        if (secretRef == null || secretRef.isBlank()) {
            throw new IllegalArgumentException("Secret reference key must not be blank.");
        }
        String url = String.format(DATA_PATH_TEMPLATE, vaultAddr, mountPath, secretRef);

        try {
            // KV v2 write: POST {mount}/data/{path} with {"data": {"value": "..."}}
            String body = objectMapper.writeValueAsString(java.util.Map.of("data", java.util.Map.of("value", secretValue)));

            webClient.post()
                    .uri(url)
                    .header("X-Vault-Token", vaultToken)
                    .header("Content-Type", "application/json")
                    .bodyValue(body)
                    .retrieve()
                    .toBodilessEntity()
                    .block();

            log.info("Secret stored in Vault under ref [{}]", secretRef);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to store secret in Vault for ref [" + secretRef + "]: " + ex.getMessage(), ex);
        }
    }

    @Override
    public String retrieve(String secretRef) {
        String url = String.format(DATA_PATH_TEMPLATE, vaultAddr, mountPath, secretRef);

        try {
            // KV v2 read response: {"data": {"data": {"value": "..."}}}
            String response = webClient.get()
                    .uri(url)
                    .header("X-Vault-Token", vaultToken)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            if (response == null) {
                return null;
            }
            JsonNode node = objectMapper.readTree(response).path("data").path("data").path("value");
            return node.isMissingNode() || node.isNull() ? null : node.asText();
        } catch (Exception e) {
            log.warn("Failed to retrieve secret [{}] from Vault: {}", secretRef, e.getMessage());
            return null;
        }
    }

    @Override
    public void delete(String secretRef) {
        // KV v2 permanent deletion requires a DELETE on the metadata path.
        String url = String.format(META_PATH_TEMPLATE, vaultAddr, mountPath, secretRef);

        webClient.delete()
                .uri(url)
                .header("X-Vault-Token", vaultToken)
                .retrieve()
                .toBodilessEntity()
                .block();

        log.info("Secret permanently deleted from Vault for ref [{}]", secretRef);
    }
}

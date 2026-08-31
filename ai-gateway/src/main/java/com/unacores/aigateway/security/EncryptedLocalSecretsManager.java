package com.unacores.aigateway.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Persistent, AES-256-GCM encrypted local SecretsManager for development and on-prem deployments.
 *
 * <p>Persists custom plugin credentials to an encrypted file (default {@code ./data/secrets.enc})
 * so that API keys survive service restarts, while ensuring no plaintext credentials are ever
 * stored in database tables or committed to version control.
 *
 * <p>Active profiles: any profile that is NOT "prod" and NOT "vault".
 * In production Vault deployments, set the active profile to "prod" or "vault" to activate {@link VaultSecretsManager}.
 */
@Component
@Profile("!prod & !vault")
public class EncryptedLocalSecretsManager implements SecretsManager {

    private static final Logger log = LoggerFactory.getLogger(EncryptedLocalSecretsManager.class);
    private static final String AES_GCM_NO_PADDING = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH_BITS = 128;
    private static final int GCM_IV_LENGTH_BYTES = 12;
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final Path secretsFilePath;
    private final Path keyFilePath;
    private final String configuredMasterKey;
    private final ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();
    private final Object writeLock = new Object();
    private SecretKey secretKey;

    public EncryptedLocalSecretsManager(
            @Value("${ai-gateway.secrets.file-path:./data/secrets.enc}") String secretsFilePath,
            @Value("${ai-gateway.secrets.key-path:./data/.master.key}") String keyFilePath,
            @Value("${AI_GATEWAY_MASTER_KEY:${ai-gateway.secrets.master-key:}}") String configuredMasterKey) {
        this.secretsFilePath = Path.of(secretsFilePath);
        this.keyFilePath = Path.of(keyFilePath);
        this.configuredMasterKey = configuredMasterKey;
    }

    @PostConstruct
    public void init() {
        try {
            initMasterKey();
            loadSecrets();
            log.info("[SECRETS] AES-256-GCM local encrypted vault initialized. Loaded {} persistent secret(s) from [{}]",
                    cache.size(), secretsFilePath);
        } catch (Exception ex) {
            log.error("[SECRETS] Failed to initialize AES-256-GCM local secrets store: {}", ex.getMessage(), ex);
            throw new IllegalStateException("Failed to initialize encrypted secrets vault", ex);
        }
    }

    private void initMasterKey() throws Exception {
        byte[] keyBytes;
        if (configuredMasterKey != null && !configuredMasterKey.isBlank()) {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            keyBytes = sha256.digest(configuredMasterKey.getBytes(StandardCharsets.UTF_8));
        } else {
            // Ensure parent directory exists
            if (keyFilePath.getParent() != null) {
                Files.createDirectories(keyFilePath.getParent());
            }

            if (Files.exists(keyFilePath)) {
                keyBytes = Files.readAllBytes(keyFilePath);
                if (keyBytes.length != 32) {
                    MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
                    keyBytes = sha256.digest(keyBytes);
                }
            } else {
                keyBytes = new byte[32];
                SECURE_RANDOM.nextBytes(keyBytes);
                Files.write(keyFilePath, keyBytes);
                log.info("[SECRETS] Generated new persistent local master key at [{}]", keyFilePath);
            }
        }
        this.secretKey = new SecretKeySpec(keyBytes, "AES");
    }

    private void loadSecrets() {
        if (!Files.exists(secretsFilePath)) {
            return;
        }

        try {
            byte[] fileBytes = Files.readAllBytes(secretsFilePath);
            if (fileBytes.length <= GCM_IV_LENGTH_BYTES) {
                log.warn("[SECRETS] Secrets file at [{}] is empty. Starting with empty store.", secretsFilePath);
                return;
            }

            byte[] iv = Arrays.copyOfRange(fileBytes, 0, GCM_IV_LENGTH_BYTES);
            byte[] ciphertext = Arrays.copyOfRange(fileBytes, GCM_IV_LENGTH_BYTES, fileBytes.length);

            Cipher cipher = Cipher.getInstance(AES_GCM_NO_PADDING);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv));
            byte[] plaintextBytes = cipher.doFinal(ciphertext);

            Map<String, String> loaded = OBJECT_MAPPER.readValue(
                    plaintextBytes, new TypeReference<Map<String, String>>() {});
            if (loaded != null) {
                cache.putAll(loaded);
            }
        } catch (Exception ex) {
            log.error("[SECRETS] Could not decrypt [{}] (master key mismatch or corrupt file): {}",
                    secretsFilePath, ex.getMessage());
        }
    }

    @Override
    public void store(String secretRef, String secretValue) {
        if (secretRef == null || secretRef.isBlank()) {
            throw new IllegalArgumentException("Secret reference key must not be blank.");
        }
        if (secretValue == null) {
            delete(secretRef);
            return;
        }

        cache.put(secretRef, secretValue);
        persistToFile();
        log.info("Secret stored and persisted under ref [{}]", secretRef);
    }

    @Override
    public String retrieve(String secretRef) {
        if (secretRef == null || secretRef.isBlank()) {
            return null;
        }
        return cache.get(secretRef);
    }

    @Override
    public void delete(String secretRef) {
        if (secretRef == null || secretRef.isBlank()) {
            return;
        }
        String removed = cache.remove(secretRef);
        if (removed != null) {
            persistToFile();
            log.info("Secret deleted for ref [{}]", secretRef);
        }
    }

    private void persistToFile() {
        synchronized (writeLock) {
            try {
                if (secretsFilePath.getParent() != null) {
                    Files.createDirectories(secretsFilePath.getParent());
                }

                byte[] iv = new byte[GCM_IV_LENGTH_BYTES];
                SECURE_RANDOM.nextBytes(iv);

                Cipher cipher = Cipher.getInstance(AES_GCM_NO_PADDING);
                cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv));

                byte[] plaintext = OBJECT_MAPPER.writeValueAsBytes(cache);
                byte[] ciphertext = cipher.doFinal(plaintext);

                byte[] payload = new byte[iv.length + ciphertext.length];
                System.arraycopy(iv, 0, payload, 0, iv.length);
                System.arraycopy(ciphertext, 0, payload, iv.length, ciphertext.length);

                Path tempFile = Path.of(secretsFilePath.toString() + ".tmp");
                Files.write(tempFile, payload);
                Files.move(tempFile, secretsFilePath,
                        StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (Exception ex) {
                log.error("[SECRETS] Failed to persist encrypted secrets to [{}]: {}", secretsFilePath, ex.getMessage(), ex);
                throw new RuntimeException("Failed to persist secret to local vault: " + ex.getMessage(), ex);
            }
        }
    }
}

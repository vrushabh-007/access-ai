package com.unacores.aigateway.service;

import com.unacores.aigateway.dto.CreatePluginInstanceRequest;
import com.unacores.aigateway.dto.UpdatePluginInstanceRequest;
import com.unacores.aigateway.entity.AiPluginInstance;
import com.unacores.aigateway.entity.AiProviderConfig;
import com.unacores.aigateway.repository.AiPluginInstanceRepository;
import com.unacores.aigateway.registry.PluginRegistry;
import com.unacores.aigateway.security.SecretsManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unacores.aigateway.dto.TestPluginResponse;
import com.unacores.aigateway.provider.RequestFormat;
import com.unacores.aigateway.provider.impl.GenericHttpAdapter;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PluginInstanceService {

    private static final String SECRET_REF_PREFIX = "custom-plugin-api-key:";

    private final AiPluginInstanceRepository instanceRepository;
    private final SecretsManager secretsManager;
    private final PluginRegistry pluginRegistry;
    private final WebClient.Builder webClientBuilder;

    public java.util.List<AiPluginInstance> listCustomInstances() {
        return instanceRepository.findByEnabledTrue();
    }

    @Transactional
    public AiPluginInstance createInstance(CreatePluginInstanceRequest request) {
        if (instanceRepository.existsByInstanceKey(request.getInstanceKey())) {
            throw new IllegalArgumentException("An instance with key '" + request.getInstanceKey() + "' already exists.");
        }

        String secretRef = null;
        if (request.getApiKey() != null && !request.getApiKey().isBlank()) {
            secretRef = SECRET_REF_PREFIX + request.getInstanceKey();
            // Write key to secrets store — NEVER stored in the DB row
            secretsManager.store(secretRef, request.getApiKey());
            log.info("API key written to secrets store for new plugin instance [{}]", request.getInstanceKey());
        }

        AiPluginInstance instance = AiPluginInstance.builder()
                .instanceKey(request.getInstanceKey())
                .displayName(request.getDisplayName())
                .requestFormat(request.getRequestFormat())
                .baseUrl(request.getBaseUrl())
                .model(request.getModel())
                .authHeaderName(request.getAuthHeaderName() != null ? request.getAuthHeaderName() : "Authorization")
                .authHeaderValueTemplate(request.getAuthHeaderValueTemplate() != null
                        ? request.getAuthHeaderValueTemplate() : "Bearer {apiKey}")
                .apiKeySecretRef(secretRef)
                .extraHeadersJson(request.getExtraHeadersJson())
                .requestTemplateJson(request.getRequestTemplateJson())
                .responseTextPath(request.getResponseTextPath())
                .responseInputTokensPath(request.getResponseInputTokensPath())
                .responseOutputTokensPath(request.getResponseOutputTokensPath())
                .timeoutSeconds(request.getTimeoutSeconds() != null ? request.getTimeoutSeconds() : 30)
                .inputPricePer1k(request.getInputPricePer1k() != null ? request.getInputPricePer1k() : java.math.BigDecimal.ZERO)
                .outputPricePer1k(request.getOutputPricePer1k() != null ? request.getOutputPricePer1k() : java.math.BigDecimal.ZERO)
                .enabled(true)
                .createdBy(request.getCreatedBy())
                .build();

        AiPluginInstance saved = instanceRepository.save(instance);

        // Reload registry so the new adapter is immediately available
        pluginRegistry.loadGenericPluginInstances();
        log.info("Generic plugin instance [{}] created and registered", request.getInstanceKey());

        return saved;
    }

    @Transactional
    public AiPluginInstance updateInstance(String instanceKey, UpdatePluginInstanceRequest request) {
        AiPluginInstance instance = instanceRepository.findByInstanceKey(instanceKey)
                .orElseThrow(() -> new IllegalArgumentException("Plugin instance not found: " + instanceKey));

        if (request.getApiKey() != null && !request.getApiKey().isBlank()) {
            String secretRef = SECRET_REF_PREFIX + instanceKey;
            secretsManager.store(secretRef, request.getApiKey());
            instance.setApiKeySecretRef(secretRef);
            log.info("API key updated in secrets store for plugin instance [{}]", instanceKey);
        }

        if (request.getDisplayName() != null) {
            instance.setDisplayName(request.getDisplayName());
        }
        if (request.getRequestFormat() != null) {
            instance.setRequestFormat(request.getRequestFormat());
        }
        if (request.getBaseUrl() != null) {
            instance.setBaseUrl(request.getBaseUrl());
        }
        if (request.getModel() != null) {
            instance.setModel(request.getModel());
        }
        if (request.getAuthHeaderName() != null) {
            instance.setAuthHeaderName(request.getAuthHeaderName());
        }
        if (request.getAuthHeaderValueTemplate() != null) {
            instance.setAuthHeaderValueTemplate(request.getAuthHeaderValueTemplate());
        }
        if (request.getExtraHeadersJson() != null) {
            instance.setExtraHeadersJson(request.getExtraHeadersJson());
        }
        if (request.getRequestTemplateJson() != null) {
            instance.setRequestTemplateJson(request.getRequestTemplateJson());
        }
        if (request.getResponseTextPath() != null) {
            instance.setResponseTextPath(request.getResponseTextPath());
        }
        if (request.getResponseInputTokensPath() != null) {
            instance.setResponseInputTokensPath(request.getResponseInputTokensPath());
        }
        if (request.getResponseOutputTokensPath() != null) {
            instance.setResponseOutputTokensPath(request.getResponseOutputTokensPath());
        }
        if (request.getTimeoutSeconds() != null) {
            instance.setTimeoutSeconds(request.getTimeoutSeconds());
        }
        if (request.getInputPricePer1k() != null) {
            instance.setInputPricePer1k(request.getInputPricePer1k());
        }
        if (request.getOutputPricePer1k() != null) {
            instance.setOutputPricePer1k(request.getOutputPricePer1k());
        }
        if (request.getEnabled() != null) {
            instance.setEnabled(request.getEnabled());
        }

        AiPluginInstance saved = instanceRepository.save(instance);

        // Re-sync registry
        pluginRegistry.loadGenericPluginInstances();
        log.info("Generic plugin instance [{}] updated and registry reloaded", instanceKey);

        return saved;
    }

    @Transactional
    public void deleteInstance(String instanceKey) {
        AiPluginInstance instance = instanceRepository.findByInstanceKey(instanceKey)
                .orElseThrow(() -> new IllegalArgumentException("Plugin instance not found: " + instanceKey));

        // Reject deletion if this instance is the currently active plugin
        String customPluginId = "custom:" + instanceKey;
        Optional<com.unacores.aigateway.entity.AiProviderConfig> activeConfig = pluginRegistry.getActiveConfig();
        if (activeConfig.isPresent() && customPluginId.equals(activeConfig.get().getPluginId())) {
            throw new IllegalStateException(
                    "Cannot delete plugin instance [" + instanceKey + "] because it is currently the active plugin. " +
                    "Switch to a different provider before deleting.");
        }

        // Delete secret from secrets store
        if (instance.getApiKeySecretRef() != null && !instance.getApiKeySecretRef().isBlank()) {
            secretsManager.delete(instance.getApiKeySecretRef());
            log.info("API key deleted from secrets store for plugin instance [{}]", instanceKey);
        }

        instanceRepository.delete(instance);

        // loadGenericPluginInstances() now reconciles against the DB (removes any
        // "custom:*" adapter no longer enabled/present) rather than only adding, so this
        // one call both prevents re-adding the deleted instance AND removes it from the
        // live registry immediately - see PluginRegistry.loadGenericPluginInstances().
        pluginRegistry.loadGenericPluginInstances();
        log.info("Generic plugin instance [{}] deleted", instanceKey);
    }

    /**
     * Tests connectivity for an uncommitted, draft custom plugin configuration
     * before persisting it into the database.
     */
    public TestPluginResponse testDraftInstance(CreatePluginInstanceRequest request) {
        long start = System.currentTimeMillis();
        try {
            if (request.getBaseUrl() == null || request.getBaseUrl().isBlank()) {
                return TestPluginResponse.builder()
                        .pluginId(request.getInstanceKey() != null ? request.getInstanceKey() : "draft")
                        .success(false)
                        .latencyMs(0)
                        .errorMessage("Base URL is required.")
                        .build();
            }
            if (request.getModel() == null || request.getModel().isBlank()) {
                return TestPluginResponse.builder()
                        .pluginId(request.getInstanceKey() != null ? request.getInstanceKey() : "draft")
                        .success(false)
                        .latencyMs(0)
                        .errorMessage("Model Identifier is required.")
                        .build();
            }

            AiPluginInstance tempInstance = AiPluginInstance.builder()
                    .instanceKey(request.getInstanceKey() != null && !request.getInstanceKey().isBlank()
                            ? request.getInstanceKey() : "temp-draft")
                    .displayName(request.getDisplayName() != null && !request.getDisplayName().isBlank()
                            ? request.getDisplayName() : "Draft Provider")
                    .requestFormat(request.getRequestFormat() != null
                            ? request.getRequestFormat() : RequestFormat.OPENAI_CHAT_COMPLETIONS)
                    .baseUrl(request.getBaseUrl())
                    .model(request.getModel())
                    .authHeaderName(request.getAuthHeaderName() != null ? request.getAuthHeaderName() : "Authorization")
                    .authHeaderValueTemplate(request.getAuthHeaderValueTemplate() != null
                            ? request.getAuthHeaderValueTemplate() : "Bearer {apiKey}")
                    .apiKeySecretRef(request.getApiKey() != null && !request.getApiKey().isBlank() ? "draft-key" : null)
                    .extraHeadersJson(request.getExtraHeadersJson())
                    .requestTemplateJson(request.getRequestTemplateJson())
                    .responseTextPath(request.getResponseTextPath())
                    .responseInputTokensPath(request.getResponseInputTokensPath())
                    .responseOutputTokensPath(request.getResponseOutputTokensPath())
                    .timeoutSeconds(request.getTimeoutSeconds() != null ? request.getTimeoutSeconds() : 15)
                    .enabled(true)
                    .build();

            SecretsManager ephemeralSecrets = new SecretsManager() {
                @Override
                public void store(String key, String secret) {}
                @Override
                public String retrieve(String key) {
                    return request.getApiKey();
                }
                @Override
                public void delete(String key) {}
            };

            GenericHttpAdapter adapter = new GenericHttpAdapter(tempInstance, ephemeralSecrets, webClientBuilder);
            var response = adapter.generate("Connectivity test prompt.", "You are a test helper. Respond briefly.");
            long latency = System.currentTimeMillis() - start;

            return TestPluginResponse.builder()
                    .pluginId(adapter.getProviderId())
                    .success(true)
                    .latencyMs(latency)
                    .sampleOutput(response.getText())
                    .build();
        } catch (Exception ex) {
            long latency = System.currentTimeMillis() - start;
            String msg = ex.getMessage();
            if (msg == null || msg.isBlank()) {
                msg = ex.getClass().getSimpleName();
            }
            return TestPluginResponse.builder()
                    .pluginId(request.getInstanceKey() != null ? request.getInstanceKey() : "draft")
                    .success(false)
                    .latencyMs(latency)
                    .errorMessage(msg)
                    .build();
        }
    }
}

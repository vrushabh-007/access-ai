package com.unacores.aigateway.registry;

import com.unacores.aigateway.dto.PluginManifestResponse;
import com.unacores.aigateway.entity.AiPluginInstance;
import com.unacores.aigateway.entity.AiProviderConfig;
import com.unacores.aigateway.exception.BadPluginIdException;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.impl.GenericHttpAdapter;
import com.unacores.aigateway.provider.impl.MockAdapter;
import com.unacores.aigateway.repository.AiPluginInstanceRepository;
import com.unacores.aigateway.repository.AiProviderConfigRepository;
import com.unacores.aigateway.security.SecretsManager;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class PluginRegistry {

    private final Map<String, LlmProviderAdapter> adapterMap = new ConcurrentHashMap<>();
    private final AiProviderConfigRepository configRepository;
    private final AiPluginInstanceRepository pluginInstanceRepository;
    private final SecretsManager secretsManager;
    private final WebClient.Builder webClientBuilder;

    public PluginRegistry(List<LlmProviderAdapter> builtInAdapters,
                          AiProviderConfigRepository configRepository,
                          AiPluginInstanceRepository pluginInstanceRepository,
                          SecretsManager secretsManager,
                          WebClient.Builder webClientBuilder) {
        this.configRepository = configRepository;
        this.pluginInstanceRepository = pluginInstanceRepository;
        this.secretsManager = secretsManager;
        this.webClientBuilder = webClientBuilder;

        // Register all built-in Spring bean adapters first
        for (LlmProviderAdapter adapter : builtInAdapters) {
            registerAdapter(adapter);
        }

        // Load and register all enabled generic plugin instances from DB
        loadGenericPluginInstances();
    }

    public void registerAdapter(LlmProviderAdapter adapter) {
        adapterMap.put(adapter.getProviderId(), adapter);
        log.info("Registered LLM provider adapter: [{}] ({})", adapter.getProviderId(), adapter.getDisplayName());
    }

    /**
     * Removes an adapter from the live registry immediately. Used when a generic plugin
     * instance is deleted or disabled, so it stops being selectable/callable right away
     * instead of lingering in memory until the next restart.
     */
    public void deregisterAdapter(String pluginId) {
        LlmProviderAdapter removed = adapterMap.remove(pluginId);
        if (removed != null) {
            log.info("Deregistered LLM provider adapter: [{}]", pluginId);
        }
    }

    /**
     * Loads all enabled AiPluginInstance rows and registers a GenericHttpAdapter
     * for each under the id "custom:{instanceKey}". Called at startup and again
     * after each create/update/delete of a custom instance.
     *
     * This reconciles the full set of "custom:*" entries against what's currently enabled
     * in the DB - not just additive - so a disabled or deleted instance is actually removed
     * from adapterMap here too, not left behind as a still-callable zombie adapter.
     */
    public void loadGenericPluginInstances() {
        List<AiPluginInstance> instances = pluginInstanceRepository.findByEnabledTrue();

        java.util.Set<String> currentlyEnabledIds = new java.util.HashSet<>();
        for (AiPluginInstance instance : instances) {
            GenericHttpAdapter adapter = new GenericHttpAdapter(instance, secretsManager, webClientBuilder);
            adapterMap.put(adapter.getProviderId(), adapter);
            currentlyEnabledIds.add(adapter.getProviderId());
            log.info("Loaded generic plugin instance: [{}] ({})", adapter.getProviderId(), adapter.getDisplayName());
        }

        // Remove any previously-registered "custom:*" adapter that is no longer enabled
        // (deleted, or enabled flipped to false) - without this, deleted/disabled instances
        // stay selectable and callable until the process restarts.
        adapterMap.keySet().removeIf(id ->
                id.startsWith("custom:") && !currentlyEnabledIds.contains(id));
    }

    public Optional<LlmProviderAdapter> getAdapter(String pluginId) {
        return Optional.ofNullable(adapterMap.get(pluginId));
    }

    /**
     * Resolves the currently active adapter.
     *
     * Two distinct situations, handled differently on purpose:
     *  - No AiProviderConfig row exists at all yet (fresh install, nothing configured) ->
     *    defaulting to "mock" is a legitimate, safe bootstrap default.
     *  - A row exists and names a real active plugin, but that plugin is missing or has
     *    become unconfigured (e.g. an API key env var disappeared) -> this must fail loudly
     *    with a clear exception, NOT silently substitute mock. Silently falling back here
     *    would mean a real production outage could start returning canned mock text with
     *    no error surfaced anywhere. Handling an active-plugin failure by trying a
     *    configured fallback provider is AnalyzeService's job -
     *    the registry's job is only to report the true state accurately.
     */
    public LlmProviderAdapter getActiveAdapter() {
        Optional<AiProviderConfig> activeConfig = configRepository.findByIsActiveTrue();

        if (activeConfig.isEmpty()) {
            Optional<LlmProviderAdapter> anyConfigured = adapterMap.values().stream()
                    .filter(LlmProviderAdapter::isConfigured)
                    .findFirst();
            if (anyConfigured.isPresent()) {
                return anyConfigured.get();
            }
            throw new IllegalStateException(
                    "No active AI provider configured. Please register and activate an AI provider plugin in the admin console.");
        }

        String pluginId = activeConfig.get().getPluginId();
        LlmProviderAdapter adapter = adapterMap.get(pluginId);
        if (adapter == null) {
            throw new IllegalStateException(
                    "Configured active plugin '" + pluginId + "' is not installed in this service.");
        }
        if (!adapter.isConfigured()) {
            throw new IllegalStateException(
                    "Configured active plugin '" + pluginId + "' is installed but not properly configured " +
                    "(missing credentials, or disabled).");
        }
        return adapter;
    }

    public Optional<LlmProviderAdapter> getFallbackAdapter() {
        Optional<AiProviderConfig> activeConfig = configRepository.findByIsActiveTrue();
        if (activeConfig.isPresent()) {
            String fallbackId = activeConfig.get().getFallbackPluginId();
            if (fallbackId != null && !fallbackId.isBlank() && !fallbackId.equals(activeConfig.get().getPluginId())) {
                LlmProviderAdapter fallbackAdapter = adapterMap.get(fallbackId);
                if (fallbackAdapter != null && fallbackAdapter.isConfigured()) {
                    return Optional.of(fallbackAdapter);
                }
            }
        }
        return Optional.empty();
    }

    public Optional<AiProviderConfig> getActiveConfig() {
        return configRepository.findByIsActiveTrue();
    }

    public List<PluginManifestResponse> listAll() {
        List<PluginManifestResponse> manifests = new ArrayList<>();
        for (LlmProviderAdapter adapter : adapterMap.values()) {
            manifests.add(PluginManifestResponse.builder()
                    .id(adapter.getProviderId())
                    .displayName(adapter.getDisplayName())
                    .requiredConfigFields(adapter.getRequiredConfigFields())
                    .configured(adapter.isConfigured())
                    .build());
        }
        return manifests;
    }

    @Transactional
    public AiProviderConfig setActivePlugin(String pluginId, String model, String fallbackPluginId,
                                            BigDecimal inputPricePer1k, BigDecimal outputPricePer1k) {
        LlmProviderAdapter targetAdapter = adapterMap.get(pluginId);
        if (targetAdapter == null) {
            throw new BadPluginIdException("Plugin with ID '" + pluginId + "' is not installed.");
        }
        if (!targetAdapter.isConfigured()) {
            throw new BadPluginIdException("Cannot activate unconfigured plugin: " + pluginId);
        }

        if (fallbackPluginId != null && !fallbackPluginId.isBlank()) {
            LlmProviderAdapter fallbackAdapter = adapterMap.get(fallbackPluginId);
            if (fallbackAdapter == null) {
                throw new BadPluginIdException("Fallback plugin with ID '" + fallbackPluginId + "' is not installed.");
            }
            if (!fallbackAdapter.isConfigured()) {
                throw new BadPluginIdException("Cannot set unconfigured plugin as fallback: " + fallbackPluginId);
            }
        }

        configRepository.findByIsActiveTrue().ifPresent(currentActive -> {
            currentActive.setActive(false);
            configRepository.save(currentActive);
        });

        AiProviderConfig newConfig = AiProviderConfig.builder()
                .pluginId(pluginId)
                .model(model != null && !model.isBlank() ? model : pluginId + "-default")
                .fallbackPluginId(fallbackPluginId)
                .inputPricePer1k(inputPricePer1k != null ? inputPricePer1k : BigDecimal.ZERO)
                .outputPricePer1k(outputPricePer1k != null ? outputPricePer1k : BigDecimal.ZERO)
                .isActive(true)
                .build();

        return configRepository.save(newConfig);
    }
}

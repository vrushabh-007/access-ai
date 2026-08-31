package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.CreatePluginInstanceRequest;
import com.unacores.aigateway.dto.PluginManifestResponse;
import com.unacores.aigateway.dto.UpdatePluginInstanceRequest;
import com.unacores.aigateway.entity.AiPluginInstance;
import com.unacores.aigateway.registry.PluginRegistry;
import com.unacores.aigateway.service.PluginInstanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/v1/plugins")
@RequiredArgsConstructor
public class PluginController {

    private final PluginRegistry pluginRegistry;
    private final PluginInstanceService pluginInstanceService;

    /** GET /v1/plugins — list all installed plugins (built-in + custom), indistinguishable to callers. */
    @GetMapping
    public ResponseEntity<List<PluginManifestResponse>> listPlugins() {
        return ResponseEntity.ok(pluginRegistry.listAll());
    }

    /** GET /v1/plugins/custom — list full details for all enabled generic provider instances. */
    @GetMapping("/custom")
    public ResponseEntity<List<AiPluginInstance>> listCustomPlugins() {
        return ResponseEntity.ok(pluginInstanceService.listCustomInstances());
    }

    /** POST /v1/plugins/custom — create a new admin-managed generic provider instance. */
    @PostMapping("/custom")
    public ResponseEntity<AiPluginInstance> createCustomPlugin(@Valid @RequestBody CreatePluginInstanceRequest request) {
        AiPluginInstance created = pluginInstanceService.createInstance(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** PUT /v1/plugins/custom/{*instanceKey} — update an existing generic provider instance. */
    @PutMapping("/custom/{*instanceKey}")
    public ResponseEntity<AiPluginInstance> updateCustomPlugin(
            @PathVariable("instanceKey") String rawKey,
            @RequestBody UpdatePluginInstanceRequest request) {
        String instanceKey = cleanInstanceKey(rawKey);
        AiPluginInstance updated = pluginInstanceService.updateInstance(instanceKey, request);
        return ResponseEntity.ok(updated);
    }

    /**
     * DELETE /v1/plugins/custom/{*instanceKey} — remove a generic provider instance.
     * Supports multi-segment/slashed keys like "nvidia/nemotron-3.5-lightning:free".
     */
    @DeleteMapping("/custom/{*instanceKey}")
    public ResponseEntity<Void> deleteCustomPlugin(@PathVariable("instanceKey") String rawKey) {
        String instanceKey = cleanInstanceKey(rawKey);
        pluginInstanceService.deleteInstance(instanceKey);
        return ResponseEntity.noContent().build();
    }

    /**
     * POST /v1/plugins/test-draft — tests connectivity for a draft/unregistered provider
     * configuration before creating it.
     */
    @PostMapping("/test-draft")
    public ResponseEntity<com.unacores.aigateway.dto.TestPluginResponse> testDraftPlugin(
            @RequestBody CreatePluginInstanceRequest request) {
        return ResponseEntity.ok(pluginInstanceService.testDraftInstance(request));
    }

    /**
     * POST /v1/plugins/{id}/test or POST /v1/plugins/test?pluginId=... — test connectivity.
     * Fires a lightweight test prompt and measures latency/success.
     */
    @PostMapping(value = {"/test", "/{id}/test"})
    public ResponseEntity<com.unacores.aigateway.dto.TestPluginResponse> testPlugin(
            @PathVariable(value = "id", required = false) String id,
            @org.springframework.web.bind.annotation.RequestParam(value = "pluginId", required = false) String queryPluginId) {
        String pluginId = (id != null && !id.isBlank()) ? id : queryPluginId;
        if (pluginId == null || pluginId.isBlank()) {
            return ResponseEntity.badRequest().body(com.unacores.aigateway.dto.TestPluginResponse.builder()
                    .pluginId("unknown")
                    .success(false)
                    .latencyMs(0)
                    .errorMessage("Plugin ID must be provided.")
                    .build());
        }
        return doTestPlugin(pluginId);
    }

    private ResponseEntity<com.unacores.aigateway.dto.TestPluginResponse> doTestPlugin(String pluginId) {
        long start = System.currentTimeMillis();
        var adapterOpt = pluginRegistry.getAdapter(pluginId);

        if (adapterOpt.isEmpty()) {
            return ResponseEntity.ok(com.unacores.aigateway.dto.TestPluginResponse.builder()
                    .pluginId(pluginId)
                    .success(false)
                    .latencyMs(System.currentTimeMillis() - start)
                    .errorMessage("Plugin with ID '" + pluginId + "' is not installed.")
                    .build());
        }

        var adapter = adapterOpt.get();
        if (!adapter.isConfigured()) {
            return ResponseEntity.ok(com.unacores.aigateway.dto.TestPluginResponse.builder()
                    .pluginId(pluginId)
                    .success(false)
                    .latencyMs(System.currentTimeMillis() - start)
                    .errorMessage("Plugin with ID '" + pluginId + "' is not configured (missing API key or endpoint config).")
                    .build());
        }

        try {
            var response = adapter.generate("Connectivity test prompt.", "You are a test helper. Respond briefly.");
            long latency = System.currentTimeMillis() - start;
            return ResponseEntity.ok(com.unacores.aigateway.dto.TestPluginResponse.builder()
                    .pluginId(pluginId)
                    .success(true)
                    .latencyMs(latency)
                    .sampleOutput(response.getText())
                    .build());
        } catch (Exception ex) {
            long latency = System.currentTimeMillis() - start;
            return ResponseEntity.ok(com.unacores.aigateway.dto.TestPluginResponse.builder()
                    .pluginId(pluginId)
                    .success(false)
                    .latencyMs(latency)
                    .errorMessage(ex.getMessage())
                    .build());
        }
    }

    private String cleanInstanceKey(String rawKey) {
        if (rawKey == null) {
            return "";
        }
        String key = rawKey.startsWith("/") ? rawKey.substring(1) : rawKey;
        return java.net.URLDecoder.decode(key, java.nio.charset.StandardCharsets.UTF_8);
    }
}


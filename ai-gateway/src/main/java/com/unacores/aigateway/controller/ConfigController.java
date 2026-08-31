package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.ActivePluginRequest;
import com.unacores.aigateway.entity.AiProviderConfig;
import com.unacores.aigateway.registry.PluginRegistry;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1")
@RequiredArgsConstructor
public class ConfigController {

    private final PluginRegistry pluginRegistry;

    @PutMapping("/config/active-plugin")
    public ResponseEntity<AiProviderConfig> setActivePlugin(@RequestBody ActivePluginRequest request) {
        AiProviderConfig updated = pluginRegistry.setActivePlugin(
                request.getPluginId(),
                request.getModel(),
                request.getFallbackPluginId(),
                request.getInputPricePer1k(),
                request.getOutputPricePer1k()
        );
        return ResponseEntity.ok(updated);
    }
}

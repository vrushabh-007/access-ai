package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PluginManifestResponse {
    private String id;
    private String displayName;
    private List<String> requiredConfigFields;
    private boolean configured;
}

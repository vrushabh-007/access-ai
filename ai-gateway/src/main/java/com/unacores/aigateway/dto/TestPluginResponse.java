package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Outbound response body for POST /v1/plugins/{id}/test (see design.md §4).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestPluginResponse {
    private String pluginId;
    private boolean success;
    private long latencyMs;
    private String sampleOutput;
    private String errorMessage;
}

package com.unacores.aigateway.dto;

import com.unacores.aigateway.entity.TenantStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Returned exactly once when a tenant is created or its key is rotated.
 * Contains the raw API key formatted as {@code {lookupId}.{secret}} (e.g. {@code tk_a1B2c3D4e5F6.k7L8m9N0...}) —
 * this is the only time it is ever exposed; subsequent reads never include it.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateTenantResponse {

    private UUID id;
    private String name;
    private String apiKeyPrefix;
    private String assignedPluginId;
    private TenantStatus status;
    private String apiKey;
}

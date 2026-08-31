package com.unacores.aigateway.dto;

import com.unacores.aigateway.entity.TenantStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/**
 * Read-only tenant summary for admin listing. Never exposes {@code apiKeyHash} or
 * the raw API key — only the 8-char prefix for identification.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TenantSummaryResponse {

    private UUID id;
    private String name;
    private String apiKeyPrefix;
    private String assignedPluginId;
    private TenantStatus status;
    private Instant createdAt;
}

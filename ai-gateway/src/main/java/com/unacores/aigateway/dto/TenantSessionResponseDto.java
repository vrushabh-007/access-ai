package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TenantSessionResponseDto {

    private UUID id;
    private UUID tenantId;
    private String tenantName;
    private Integer promptTemplateId;
    private String inputData;
    private String outputData;
    private boolean isParsed;
    private String provider;
    private String model;
    private long inputTokens;
    private long outputTokens;
    private String status;
    private String errorMessage;
    private Instant createdAt;
}

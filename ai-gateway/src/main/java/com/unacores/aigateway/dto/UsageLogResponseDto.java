package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UsageLogResponseDto {

    private UUID id;
    private String callerService;
    private String callerUserId;
    private String callerConversationId;
    private UUID tenantId;
    private String tenantName;
    private String provider;
    private String model;
    private long inputTokens;
    private long outputTokens;
    private long totalTokens;
    private BigDecimal inputCost;
    private BigDecimal outputCost;
    private BigDecimal totalCost;
    private String requestData;
    private String responseData;
    private String status;
    private String errorMessage;
    private Instant createdAt;
    private Long latencyMs;
}

package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecutiveMetricsDto {

    private long totalRequests;
    private double requestsChangePercent;
    private long activeUsers;
    private long activeTenantSessions;
    private long totalTokens;
    private double avgResponseTimeMs;
    private double successRate;
    private double errorRate;
    private BigDecimal totalCostUsd;
    private Map<String, Long> providerTokens;
    private Map<String, Long> providerRequests;
    private List<Long> hourlyDistribution;
}

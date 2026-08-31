package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.ExecutiveMetricsDto;
import com.unacores.aigateway.dto.TenantSessionResponseDto;
import com.unacores.aigateway.dto.UsageLogResponseDto;
import com.unacores.aigateway.service.UsageLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Controller providing usage tracking, cost audits, and platform analytics
 * to the admin console. Protected by {@code X-Service-Token} via {@code ServiceAuthFilter}.
 */
@RestController
@RequestMapping("/v1/admin")
@RequiredArgsConstructor
public class AdminUsageController {

    private final UsageLogService usageLogService;

    /**
     * GET /v1/admin/usage-logs — retrieves all recorded AI usage logs, ordered newest first.
     */
    @GetMapping("/usage-logs")
    public ResponseEntity<List<UsageLogResponseDto>> getUsageLogs() {
        return ResponseEntity.ok(usageLogService.getUsageLogs());
    }

    /**
     * GET /v1/admin/metrics — retrieves computed platform KPI metrics.
     */
    @GetMapping("/metrics")
    public ResponseEntity<ExecutiveMetricsDto> getExecutiveMetrics() {
        return ResponseEntity.ok(usageLogService.getExecutiveMetrics());
    }

    /**
     * GET /v1/admin/audit-logs — retrieves tenant session audit records.
     */
    @GetMapping("/audit-logs")
    public ResponseEntity<List<TenantSessionResponseDto>> getAuditLogs() {
        return ResponseEntity.ok(usageLogService.getSessionAuditLogs());
    }
}

package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.AnalyzeDataOnlyRequestDto;
import com.unacores.aigateway.dto.AnalyzeRequestDto;
import com.unacores.aigateway.dto.AnalyzeResponseDto;
import com.unacores.aigateway.entity.Tenant;
import com.unacores.aigateway.security.TenantApiKeyFilter;
import com.unacores.aigateway.service.AnalyzeService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * B2B tenant-facing endpoints. Authenticated via {@code X-Api-Key} header
 * (resolved by {@link TenantApiKeyFilter}), not by {@code X-Service-Token}.
 *
 * Two ways to call this:
 *  - Generic: POST /v1/analyze with {promptId, data} - works for any template,
 *    including future ones added without a new endpoint.
 *  - Dedicated: POST /v1/analyze/loan-eligibility, POST /v1/analyze/cashflow-analysis,
 *    with just {data} - the endpoint itself implies the template, no promptId needed.
 *    Add a new dedicated method here (mirroring the pattern below) whenever a template
 *    is common enough to deserve its own documented, stable route.
 */
@RestController
@RequestMapping("/v1")
@RequiredArgsConstructor
public class AnalyzeController {

    private final AnalyzeService analyzeService;

    @PostMapping("/analyze")
    public ResponseEntity<AnalyzeResponseDto> analyze(
            @Valid @RequestBody AnalyzeRequestDto request,
            HttpServletRequest httpRequest) {

        Tenant tenant = resolveTenant(httpRequest);
        AnalyzeResponseDto response = analyzeService.analyze(tenant, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/analyze/loan-eligibility")
    public ResponseEntity<AnalyzeResponseDto> analyzeLoanEligibility(
            @Valid @RequestBody AnalyzeDataOnlyRequestDto request,
            HttpServletRequest httpRequest) {

        Tenant tenant = resolveTenant(httpRequest);
        AnalyzeResponseDto response = analyzeService.analyzeByCode(tenant, "LOAN_ELIGIBILITY", request.getData());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/analyze/cashflow-analysis")
    public ResponseEntity<AnalyzeResponseDto> analyzeCashflow(
            @Valid @RequestBody AnalyzeDataOnlyRequestDto request,
            HttpServletRequest httpRequest) {

        Tenant tenant = resolveTenant(httpRequest);
        AnalyzeResponseDto response = analyzeService.analyzeByCode(tenant, "CASHFLOW_ANALYSIS", request.getData());
        return ResponseEntity.ok(response);
    }

    private Tenant resolveTenant(HttpServletRequest httpRequest) {
        Tenant tenant = (Tenant) httpRequest.getAttribute(TenantApiKeyFilter.TENANT_ATTRIBUTE);
        if (tenant == null) {
            // Should be unreachable in practice - TenantApiKeyFilter rejects with 401 before
            // the controller is ever invoked. This is a defensive check, not the primary guard.
            throw new IllegalStateException("No authenticated tenant found on request - TenantApiKeyFilter should have rejected this.");
        }
        return tenant;
    }
}

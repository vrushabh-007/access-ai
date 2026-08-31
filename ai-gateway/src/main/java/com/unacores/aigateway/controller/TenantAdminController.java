package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.CreateTenantRequest;
import com.unacores.aigateway.dto.CreateTenantResponse;
import com.unacores.aigateway.dto.TenantSummaryResponse;
import com.unacores.aigateway.dto.UpdateTenantRequest;
import com.unacores.aigateway.service.TenantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Admin-only tenant management endpoints. Protected by {@code X-Service-Token}
 * (the existing {@code ServiceAuthFilter}), never by {@code X-Api-Key}.
 */
@RestController
@RequestMapping("/v1/admin/tenants")
@RequiredArgsConstructor
public class TenantAdminController {

    private final TenantService tenantService;

    /**
     * Create a new tenant. The response includes the raw API key exactly once —
     * it is never exposed again in any subsequent read.
     */
    @PostMapping
    public ResponseEntity<CreateTenantResponse> createTenant(@Valid @RequestBody CreateTenantRequest request) {
        CreateTenantResponse response = tenantService.createTenant(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * List all tenants. Returns summaries only — never leaks apiKeyHash or the raw key.
     */
    @GetMapping
    public ResponseEntity<List<TenantSummaryResponse>> listTenants() {
        return ResponseEntity.ok(tenantService.listTenants());
    }

    /**
     * Update a tenant's assigned plugin and/or status (ACTIVE/SUSPENDED).
     */
    @PutMapping("/{id}")
    public ResponseEntity<TenantSummaryResponse> updateTenant(
            @PathVariable UUID id,
            @RequestBody UpdateTenantRequest request) {
        TenantSummaryResponse response = tenantService.updateTenant(id, request);
        return ResponseEntity.ok(response);
    }

    /**
     * Regenerates/rotates an existing tenant's API key and returns a new raw API key once.
     */
    @PostMapping("/{id}/rotate-key")
    public ResponseEntity<CreateTenantResponse> rotateApiKey(@PathVariable UUID id) {
        CreateTenantResponse response = tenantService.rotateApiKey(id);
        return ResponseEntity.ok(response);
    }
}

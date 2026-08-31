package com.unacores.aigateway.service;

import com.unacores.aigateway.dto.CreateTenantRequest;
import com.unacores.aigateway.dto.CreateTenantResponse;
import com.unacores.aigateway.dto.TenantSummaryResponse;
import com.unacores.aigateway.dto.UpdateTenantRequest;
import com.unacores.aigateway.entity.Tenant;
import com.unacores.aigateway.entity.TenantStatus;
import com.unacores.aigateway.registry.PluginRegistry;
import com.unacores.aigateway.repository.TenantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TenantService {

    private static final String LOOKUP_ID_PREFIX = "tk_";
    private static final int LOOKUP_ID_RANDOM_BYTES = 9; // 9 bytes Base64URL = 12 URL-safe chars
    private static final int SECRET_BYTE_LENGTH = 32;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final TenantRepository tenantRepository;
    private final PluginRegistry pluginRegistry;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    /**
     * Creates a new tenant, generates a structured API key in {@code {lookupId}.{secret}} format,
     * BCrypt-hashes only the {@code secret}, persists {@code lookupId} unhashed in {@code apiKeyLookupId},
     * and returns the full raw key exactly once in the response.
     */
    @Transactional
    public CreateTenantResponse createTenant(CreateTenantRequest request) {
        String resolvedPluginId = request.getAssignedPluginId();
        if (pluginRegistry.getAdapter(resolvedPluginId).isEmpty()) {
            if (pluginRegistry.getAdapter("custom:" + resolvedPluginId).isPresent()) {
                resolvedPluginId = "custom:" + resolvedPluginId;
            } else {
                throw new IllegalArgumentException(
                        "Plugin '" + request.getAssignedPluginId() + "' is not installed.");
            }
        }

        String lookupId = generateLookupId();
        String secret = generateSecret();
        String rawApiKey = lookupId + "." + secret;
        String apiKeyHash = passwordEncoder.encode(secret);

        Tenant tenant = Tenant.builder()
                .name(request.getName())
                .apiKeyLookupId(lookupId)
                .apiKeyHash(apiKeyHash)
                .apiKeyPrefix(lookupId)
                .assignedPluginId(resolvedPluginId)
                .status(TenantStatus.ACTIVE)
                .build();

        tenant = tenantRepository.save(tenant);
        log.info("Created tenant: id={}, name={}, lookupId={}, plugin={}", tenant.getId(), tenant.getName(),
                lookupId, tenant.getAssignedPluginId());

        return CreateTenantResponse.builder()
                .id(tenant.getId())
                .name(tenant.getName())
                .apiKeyPrefix(lookupId)
                .assignedPluginId(tenant.getAssignedPluginId())
                .status(tenant.getStatus())
                .apiKey(rawApiKey)
                .build();
    }

    /**
     * Lists all tenants as summaries — never leaks apiKeyHash or the raw key.
     */
    public List<TenantSummaryResponse> listTenants() {
        return tenantRepository.findAll().stream()
                .map(this::toSummary)
                .collect(Collectors.toList());
    }

    /**
     * Updates a tenant's assigned plugin and/or status.
     */
    @Transactional
    public TenantSummaryResponse updateTenant(UUID tenantId, UpdateTenantRequest request) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Tenant not found: " + tenantId));

        if (request.getAssignedPluginId() != null && !request.getAssignedPluginId().isBlank()) {
            String resolvedPluginId = request.getAssignedPluginId();
            if (pluginRegistry.getAdapter(resolvedPluginId).isEmpty()) {
                if (pluginRegistry.getAdapter("custom:" + resolvedPluginId).isPresent()) {
                    resolvedPluginId = "custom:" + resolvedPluginId;
                } else {
                    throw new IllegalArgumentException(
                            "Plugin '" + request.getAssignedPluginId() + "' is not installed.");
                }
            }
            tenant.setAssignedPluginId(resolvedPluginId);
        }

        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            try {
                TenantStatus newStatus = TenantStatus.valueOf(request.getStatus().toUpperCase());
                tenant.setStatus(newStatus);
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException(
                        "Invalid status: '" + request.getStatus() + "'. Valid values: ACTIVE, SUSPENDED.");
            }
        }

        tenant = tenantRepository.save(tenant);
        log.info("Updated tenant: id={}, plugin={}, status={}", tenant.getId(),
                tenant.getAssignedPluginId(), tenant.getStatus());

        return toSummary(tenant);
    }

    /**
     * Regenerates/rotates a tenant's API key in {@code {lookupId}.{secret}} format.
     * Invalidates the previous key and returns a new raw API key once in the response.
     */
    @Transactional
    public CreateTenantResponse rotateApiKey(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Tenant not found: " + tenantId));

        String lookupId = generateLookupId();
        String secret = generateSecret();
        String rawApiKey = lookupId + "." + secret;
        String apiKeyHash = passwordEncoder.encode(secret);

        tenant.setApiKeyLookupId(lookupId);
        tenant.setApiKeyHash(apiKeyHash);
        tenant.setApiKeyPrefix(lookupId);
        tenantRepository.save(tenant);

        log.info("Rotated API key for tenant: id={}, name={}, lookupId={}", tenant.getId(), tenant.getName(), lookupId);

        return CreateTenantResponse.builder()
                .id(tenant.getId())
                .name(tenant.getName())
                .apiKeyPrefix(lookupId)
                .assignedPluginId(tenant.getAssignedPluginId())
                .status(tenant.getStatus())
                .apiKey(rawApiKey)
                .build();
    }

    private TenantSummaryResponse toSummary(Tenant tenant) {
        return TenantSummaryResponse.builder()
                .id(tenant.getId())
                .name(tenant.getName())
                .apiKeyPrefix(tenant.getApiKeyPrefix())
                .assignedPluginId(tenant.getAssignedPluginId())
                .status(tenant.getStatus())
                .createdAt(tenant.getCreatedAt())
                .build();
    }

    private String generateLookupId() {
        byte[] bytes = new byte[LOOKUP_ID_RANDOM_BYTES];
        SECURE_RANDOM.nextBytes(bytes);
        return LOOKUP_ID_PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String generateSecret() {
        byte[] bytes = new byte[SECRET_BYTE_LENGTH];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}

package com.unacores.aigateway.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/**
 * A B2B tenant (e.g. a bank) that can call {@code POST /v1/analyze} with its own API key.
 *
 * <p>The API key follows the structured format {@code {lookupId}.{secret}} (e.g. {@code tk_a1B2c3D4e5F6.k7L8m9N0...}).
 * The {@code lookupId} is stored unhashed in {@code apiKeyLookupId} (indexed, unique) for fast single-row candidate lookup,
 * while the high-entropy {@code secret} is one-way BCrypt hashed into {@code apiKeyHash}.
 * The raw key is returned exactly once in the creation/rotation response and never persisted in full.
 */
@Data
@Entity
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(
        name = "tenant",
        indexes = {
                @Index(name = "idx_tenant_lookup_id", columnList = "api_key_lookup_id")
        }
)
public class Tenant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "name", nullable = false, length = 128)
    private String name;

    @Column(name = "api_key_lookup_id", nullable = false, unique = true, length = 32)
    private String apiKeyLookupId;

    @Column(name = "api_key_hash", nullable = false, length = 256)
    private String apiKeyHash;

    @Column(name = "api_key_prefix", nullable = false, length = 32)
    private String apiKeyPrefix;

    @Column(name = "assigned_plugin_id", nullable = false, length = 64)
    private String assignedPluginId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    @Builder.Default
    private TenantStatus status = TenantStatus.ACTIVE;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}

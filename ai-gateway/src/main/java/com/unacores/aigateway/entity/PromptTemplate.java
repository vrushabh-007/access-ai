package com.unacores.aigateway.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * A reusable prompt template that tenants reference by {@code id} (a stable integer)
 * when calling {@code POST /v1/analyze}.
 *
 * <p>The {@code systemPrompt} field contains the full system instruction, including
 * any JSON-output constraints. The {@code code} field is a human-readable unique slug
 * (e.g. {@code LOAN_ELIGIBILITY}).
 *
 * <p>IDs are manually assigned small integers — not auto-generated UUIDs — so they
 * are stable, referenceable numbers that tenants can hard-code in their integrations.
 */
@Data
@Entity
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "prompt_template")
public class PromptTemplate {

    @Id
    private Integer id;

    @Column(name = "code", nullable = false, unique = true, length = 64)
    private String code;

    @Column(name = "system_prompt", nullable = false, columnDefinition = "TEXT")
    private String systemPrompt;

    @Column(name = "enabled", nullable = false)
    private boolean enabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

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

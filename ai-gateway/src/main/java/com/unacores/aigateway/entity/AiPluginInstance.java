package com.unacores.aigateway.entity;

import com.unacores.aigateway.provider.RequestFormat;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Entity
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "ai_plugin_instance")
public class AiPluginInstance {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Unique slug — becomes plugin ID "custom:{instanceKey}" in the registry. */
    @Column(name = "instance_key", nullable = false, unique = true, length = 64)
    private String instanceKey;

    @Column(name = "display_name", nullable = false, length = 128)
    private String displayName;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_format", nullable = false, length = 32)
    private RequestFormat requestFormat;

    @Column(name = "base_url", nullable = false, length = 256)
    private String baseUrl;

    @Column(name = "model", nullable = false, length = 128)
    private String model;

    /** HTTP header name to send the API key in (default: Authorization). */
    @Column(name = "auth_header_name", length = 64)
    private String authHeaderName;

    /**
     * Template for the auth header value, e.g. "Bearer {apiKey}".
     * The literal placeholder {apiKey} is substituted at call time from the secrets store.
     * This column never holds the real API key.
     */
    @Column(name = "auth_header_value_template", length = 256)
    private String authHeaderValueTemplate;

    /**
     * Logical reference (alias/path) into the secrets manager where the real API
     * key is stored. Never the key itself.
     */
    @com.fasterxml.jackson.annotation.JsonIgnore
    @Column(name = "api_key_secret_ref", length = 256)
    private String apiKeySecretRef;

    /** Optional extra HTTP headers JSON (nullable). */
    @Column(name = "extra_headers_json", columnDefinition = "TEXT")
    private String extraHeadersJson;

    // --- CUSTOM_JSON_PATH fields (null for OPENAI_CHAT_COMPLETIONS) ---

    @Column(name = "request_template_json", columnDefinition = "TEXT")
    private String requestTemplateJson;

    @Column(name = "response_text_path", length = 256)
    private String responseTextPath;

    @Column(name = "response_input_tokens_path", length = 256)
    private String responseInputTokensPath;

    @Column(name = "response_output_tokens_path", length = 256)
    private String responseOutputTokensPath;

    @Column(name = "timeout_seconds")
    private Integer timeoutSeconds;

    @Column(name = "input_price_per_1k", precision = 12, scale = 6)
    private java.math.BigDecimal inputPricePer1k;

    @Column(name = "output_price_per_1k", precision = 12, scale = 6)
    private java.math.BigDecimal outputPricePer1k;

    /** Disabled instances never appear in GET /v1/plugins. */
    @Column(name = "enabled", nullable = false)
    private boolean enabled;

    @Column(name = "created_by", length = 128)
    private String createdBy;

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

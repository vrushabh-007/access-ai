package com.unacores.aigateway.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Binds ai-gateway.cors.* from application.yml (or environment overrides).
 *
 * Required property:
 *   ai-gateway.cors.allowed-origins — comma-separated list of origins the admin
 *   console is served from, e.g. https://console.yourdomain.com,http://localhost:3000
 *
 * This list must be non-empty in any non-dev/non-test profile — CorsConfig enforces
 * this at startup so a misconfigured deployment fails fast rather than silently
 * accepting all origins.
 */
@Component
@ConfigurationProperties(prefix = "ai-gateway.cors")
public class CorsProperties {

    /**
     * Explicit list of allowed CORS origins. Never a wildcard — a concrete list is
     * required for allowCredentials(true) to be safe (browsers reject wildcard + credentials).
     */
    private List<String> allowedOrigins = List.of();

    public List<String> getAllowedOrigins() {
        return allowedOrigins;
    }

    public void setAllowedOrigins(List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }
}

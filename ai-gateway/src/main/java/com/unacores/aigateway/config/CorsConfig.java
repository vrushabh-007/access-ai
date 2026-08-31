package com.unacores.aigateway.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.List;

/**
 * CORS policy for ai-gateway.
 *
 * Origin allowlist is driven exclusively by ai-gateway.cors.allowed-origins (a
 * comma-separated env var or YAML list). A wildcard is never used because this
 * mapping carries allowCredentials(true) — browsers refuse wildcard + credentials,
 * and even if they didn't, wildcard defeats the purpose of the restriction entirely.
 *
 * Startup enforcement:
 *   - dev / test profiles: an empty allowlist is permitted (logs a warning and defaults
 *     to http://localhost:3000 so local development works without mandatory config).
 *   - all other profiles: an empty allowlist is a hard startup failure so a misconfigured
 *     production deployment is caught immediately rather than silently accepting all origins.
 */
@Configuration
public class CorsConfig {

    private static final Logger log = LoggerFactory.getLogger(CorsConfig.class);

    private static final List<String> DEV_PROFILES = List.of("dev", "test");
    private static final List<String> DEV_FALLBACK_ORIGINS = List.of("http://localhost:3000", "http://localhost:3001");

    private final CorsProperties corsProperties;
    private final Environment environment;

    public CorsConfig(CorsProperties corsProperties, Environment environment) {
        this.corsProperties = corsProperties;
        this.environment = environment;
    }

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        List<String> origins = resolveOrigins();
        log.info("CORS allowed origins: {}", origins);

        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**")
                        .allowedOrigins(origins.toArray(String[]::new))
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH")
                        .allowedHeaders("*")
                        .allowCredentials(true)
                        .maxAge(3600);
            }
        };
    }

    /**
     * Returns the final origin list after enforcing the non-dev startup guard.
     * Throws IllegalStateException in non-dev/non-test profiles when no origins are configured,
     * so the service refuses to start rather than silently running with open CORS.
     */
    private List<String> resolveOrigins() {
        List<String> configured = corsProperties.getAllowedOrigins();

        if (!configured.isEmpty()) {
            return configured;
        }

        boolean isRelaxedProfile = Arrays.stream(environment.getActiveProfiles())
                .anyMatch(p -> DEV_PROFILES.contains(p.toLowerCase()));

        // Also treat the default profile (no active profile set) as dev-equivalent,
        // since the typical local-dev startup has no explicit profile.
        boolean isDefaultProfile = environment.getActiveProfiles().length == 0;

        if (isRelaxedProfile || isDefaultProfile) {
            log.warn(
                "ai-gateway.cors.allowed-origins is not configured. "
                + "Defaulting to {} for local development. "
                + "This MUST be set explicitly in any non-dev deployment.",
                DEV_FALLBACK_ORIGINS
            );
            return DEV_FALLBACK_ORIGINS;
        }

        // Non-dev profile with no origins configured — fail fast.
        throw new IllegalStateException(
            "ai-gateway.cors.allowed-origins must be configured in non-dev profiles. "
            + "Set it to a comma-separated list of allowed origins "
            + "(e.g. AI_GATEWAY_CORS_ALLOWED_ORIGINS=https://console.yourdomain.com). "
            + "A wildcard is not accepted — allowCredentials(true) requires an explicit list."
        );
    }
}

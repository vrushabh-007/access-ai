package com.unacores.aigateway.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Minimal Spring Security configuration for a service-to-service + B2B tenant API.
 *
 * <p>Two structurally separate auth filters are wired here — they are never merged:
 * <ul>
 *   <li>{@link ServiceAuthFilter} — validates {@code X-Service-Token} for internal
 *       service-to-service and admin routes ({@code /v1/plugins}, {@code /v1/admin/*}).
 *       It self-skips {@code /health} and {@code /v1/analyze}.</li>
 *   <li>{@link TenantApiKeyFilter} — validates {@code X-Api-Key} for external B2B tenant
 *       calls to {@code /v1/analyze}. It self-skips all other paths.</li>
 * </ul>
 *
 * <p>CSRF, form login, and HTTP basic are disabled — this is a pure API service with
 * no browser-session-based authentication of its own.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   ApiLoggingFilter apiLoggingFilter,
                                                   ServiceAuthFilter serviceAuthFilter,
                                                   TenantApiKeyFilter tenantApiKeyFilter) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .headers(headers -> headers.frameOptions(frame -> frame.disable()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/v1/admin", "/v1/admin/**", "/v1/plugins", "/v1/plugins/**", "/v1/config", "/v1/config/**").authenticated()
                        .requestMatchers("/api/v1/admin/**", "/api/v1/plugins/**", "/api/v1/config/**").authenticated()
                        .anyRequest().permitAll()
                )
                .addFilterBefore(apiLoggingFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(serviceAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(tenantApiKeyFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}

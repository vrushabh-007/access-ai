package com.unacores.aigateway.security;

import com.unacores.aigateway.entity.Tenant;
import com.unacores.aigateway.entity.TenantStatus;
import com.unacores.aigateway.repository.TenantRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * Authenticates tenant API calls on {@code /v1/analyze} using the {@code X-Api-Key} header
 * or {@code Authorization: Bearer} token in {@code {lookupId}.{secret}} format.
 *
 * <p>This filter is structurally separate from {@link ServiceAuthFilter} — they handle
 * two distinct caller types with two distinct credential types and must never be merged.
 * {@code ServiceAuthFilter} covers internal service-to-service and admin routes
 * ({@code /v1/plugins}, {@code /v1/admin/*}), while this filter covers external B2B
 * tenant calls.
 *
 * <p>Authentication extracts the {@code lookupId} prefix before the first dot, queries
 * the single candidate tenant via {@code tenantRepository.findByApiKeyLookupIdAndStatus(lookupId, ACTIVE)},
 * and executes a single BCrypt match against the {@code secret} portion. No full-table tenant
 * scans or loops are ever performed.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TenantApiKeyFilter extends OncePerRequestFilter {

    public static final String API_KEY_HEADER = "X-Api-Key";
    public static final String AUTHORIZATION_HEADER = "Authorization";
    public static final String BEARER_PREFIX = "Bearer ";
    public static final String TENANT_ATTRIBUTE = "tenant.resolved";

    private final TenantRepository tenantRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        // Only apply to /v1/analyze — all other paths are handled by ServiceAuthFilter or are public
        return !path.startsWith("/v1/analyze");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String apiKey = extractApiKey(request);
        if (apiKey == null || apiKey.isBlank()) {
            rejectUnauthorized(response);
            return;
        }

        int dotIndex = apiKey.indexOf('.');
        if (dotIndex <= 0 || dotIndex >= apiKey.length() - 1) {
            log.warn("API key rejected — malformed key format, expected {lookupId}.{secret}");
            rejectUnauthorized(response);
            return;
        }

        String lookupId = apiKey.substring(0, dotIndex).trim();
        String secret = apiKey.substring(dotIndex + 1).trim();

        if (lookupId.isEmpty() || secret.isEmpty()) {
            log.warn("API key rejected — empty lookupId or secret");
            rejectUnauthorized(response);
            return;
        }

        Optional<Tenant> tenantOpt = tenantRepository.findByApiKeyLookupIdAndStatus(lookupId, TenantStatus.ACTIVE);
        if (tenantOpt.isEmpty()) {
            log.warn("API key authentication failed — no active tenant found for lookupId={}", lookupId);
            rejectUnauthorized(response);
            return;
        }

        Tenant tenant = tenantOpt.get();
        if (!passwordEncoder.matches(secret, tenant.getApiKeyHash())) {
            log.warn("API key authentication failed — secret mismatch for lookupId={}", lookupId);
            rejectUnauthorized(response);
            return;
        }

        request.setAttribute(TENANT_ATTRIBUTE, tenant);

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                "tenant:" + tenant.getId(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_TENANT"))
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);

        log.debug("Tenant authenticated: id={}, name={}, lookupId={}", tenant.getId(), tenant.getName(), lookupId);
        filterChain.doFilter(request, response);
    }

    private String extractApiKey(HttpServletRequest request) {
        String authHeader = request.getHeader(AUTHORIZATION_HEADER);
        if (authHeader != null && !authHeader.isBlank()) {
            if (authHeader.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
                return authHeader.substring(BEARER_PREFIX.length()).trim();
            }
            return authHeader.trim();
        }
        // Fallback to X-Api-Key for backward compatibility
        String xApiKey = request.getHeader(API_KEY_HEADER);
        if (xApiKey != null && !xApiKey.isBlank()) {
            return xApiKey.trim();
        }
        return null;
    }

    private void rejectUnauthorized(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(
                "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Invalid or missing API key (Bearer token or X-Api-Key)\"}");
    }
}

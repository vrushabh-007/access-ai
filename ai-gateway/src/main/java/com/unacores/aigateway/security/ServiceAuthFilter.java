package com.unacores.aigateway.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Filter verifying the X-Service-Token header for service-to-service authentication.
 * 
 * Note: This service assumes callers are trusted internal services — it has no per-end-user
 * auth of its own, and end-user authorization is the calling backend's responsibility,
 * not this service's.
 */
@Component
public class ServiceAuthFilter extends OncePerRequestFilter {

    public static final String AUTH_HEADER = "X-Service-Token";

    private final String configuredToken;

    public ServiceAuthFilter(
            @Value("${ai-gateway.security.service-token:${ai-gateway.service-token:dev-secret-token}}") String configuredToken) {
        this.configuredToken = configuredToken;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();

        // Only enforce X-Service-Token on protected admin/service API routes
        boolean isProtectedApi = path.startsWith("/v1/admin")
                || path.startsWith("/v1/plugins")
                || path.startsWith("/v1/config")
                || path.startsWith("/api/v1/admin")
                || path.startsWith("/api/v1/plugins")
                || path.startsWith("/api/v1/config");

        if (!isProtectedApi) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = request.getHeader(AUTH_HEADER);
        if (token != null && !token.isBlank() && token.equals(configuredToken)) {
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    "service-client",
                    null,
                    List.of(new SimpleGrantedAuthority("ROLE_SERVICE"))
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
        } else {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Missing or invalid X-Service-Token\"}");
        }
    }
}

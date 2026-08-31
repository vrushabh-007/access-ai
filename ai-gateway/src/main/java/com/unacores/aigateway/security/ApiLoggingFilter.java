package com.unacores.aigateway.security;

import com.unacores.aigateway.entity.Tenant;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Filter that maps every incoming API call into logs and MDC context.
 *
 * <p>Captures request ID, HTTP method, request URI, client IP, response status,
 * execution duration, and resolved caller/tenant identity.
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ApiLoggingFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-ID";
    public static final String MDC_REQUEST_ID = "requestId";
    public static final String MDC_METHOD = "method";
    public static final String MDC_URI = "uri";
    public static final String MDC_CLIENT_IP = "clientIp";
    public static final String MDC_STATUS = "status";
    public static final String MDC_DURATION_MS = "durationMs";
    public static final String MDC_CALLER = "caller";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        long startTime = System.currentTimeMillis();

        String requestId = request.getHeader(REQUEST_ID_HEADER);
        if (requestId == null || requestId.isBlank()) {
            requestId = UUID.randomUUID().toString();
        }

        String clientIp = resolveClientIp(request);
        String method = request.getMethod();
        String uri = request.getRequestURI();
        String queryString = request.getQueryString();
        String fullPath = queryString != null ? uri + "?" + queryString : uri;

        response.setHeader(REQUEST_ID_HEADER, requestId);

        MDC.put(MDC_REQUEST_ID, requestId);
        MDC.put(MDC_METHOD, method);
        MDC.put(MDC_URI, uri);
        MDC.put(MDC_CLIENT_IP, clientIp);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - startTime;
            int status = response.getStatus();
            String caller = resolveCaller(request);

            MDC.put(MDC_STATUS, String.valueOf(status));
            MDC.put(MDC_DURATION_MS, String.valueOf(durationMs));
            MDC.put(MDC_CALLER, caller);

            log.info("API {} {} -> status={} duration={}ms caller={} ip={} [reqId={}]",
                    method, fullPath, status, durationMs, caller, clientIp, requestId);

            MDC.clear();
        }
    }

    private String resolveCaller(HttpServletRequest request) {
        Object tenantObj = request.getAttribute(TenantApiKeyFilter.TENANT_ATTRIBUTE);
        if (tenantObj instanceof Tenant tenant) {
            return "tenant:" + tenant.getName() + " (" + tenant.getId() + ")";
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
            return auth.getName();
        }

        return "unauthenticated";
    }

    private String resolveClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isBlank()) {
            return xForwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

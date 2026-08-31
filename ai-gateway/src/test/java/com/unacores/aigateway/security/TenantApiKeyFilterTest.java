package com.unacores.aigateway.security;

import com.unacores.aigateway.entity.Tenant;
import com.unacores.aigateway.entity.TenantStatus;
import com.unacores.aigateway.repository.TenantRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TenantApiKeyFilterTest {

    @Mock
    private TenantRepository tenantRepository;

    @Mock
    private FilterChain filterChain;

    private TenantApiKeyFilter filter;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @BeforeEach
    void setUp() {
        filter = new TenantApiKeyFilter(tenantRepository);
        SecurityContextHolder.clearContext();
    }

    @Test
    void shouldNotFilter_nonAnalyzeEndpoints_returnsTrue() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/v1/plugins");
        assertThat(filter.shouldNotFilter(request)).isTrue();

        request = new MockHttpServletRequest("GET", "/health");
        assertThat(filter.shouldNotFilter(request)).isTrue();

        request = new MockHttpServletRequest("POST", "/v1/admin/tenants");
        assertThat(filter.shouldNotFilter(request)).isTrue();
    }

    @Test
    void shouldNotFilter_analyzeEndpoints_returnsFalse() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        assertThat(filter.shouldNotFilter(request)).isFalse();

        request = new MockHttpServletRequest("POST", "/v1/analyze/loan-eligibility");
        assertThat(filter.shouldNotFilter(request)).isFalse();
    }

    @Test
    void doFilter_missingApiKey_returns401() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(tenantRepository, never()).findByApiKeyLookupIdAndStatus(any(), any());
        verify(filterChain, never()).doFilter(any(), any());
    }

    @Test
    void doFilter_malformedApiKeyNoDot_returns401WithoutLookup() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        request.addHeader("X-Api-Key", "opaqueTokenWithoutDotDelimiter");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(tenantRepository, never()).findByApiKeyLookupIdAndStatus(any(), any());
        verify(filterChain, never()).doFilter(any(), any());
    }

    @Test
    void doFilter_malformedApiKeyEmptyLookupOrSecret_returns401() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        request.addHeader("X-Api-Key", ".secretWithoutLookup");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(tenantRepository, never()).findByApiKeyLookupIdAndStatus(any(), any());

        MockHttpServletRequest request2 = new MockHttpServletRequest("POST", "/v1/analyze");
        request2.addHeader("X-Api-Key", "lookupIdWithoutSecret.");
        MockHttpServletResponse response2 = new MockHttpServletResponse();

        filter.doFilter(request2, response2, filterChain);

        assertThat(response2.getStatus()).isEqualTo(401);
        verify(tenantRepository, never()).findByApiKeyLookupIdAndStatus(any(), any());
    }

    @Test
    void doFilter_unknownLookupId_returns401() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        request.addHeader("X-Api-Key", "tk_unknownId.secret123");
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(tenantRepository.findByApiKeyLookupIdAndStatus(eq("tk_unknownId"), eq(TenantStatus.ACTIVE)))
                .thenReturn(Optional.empty());

        filter.doFilter(request, response, filterChain);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(filterChain, never()).doFilter(any(), any());
    }

    @Test
    void doFilter_secretMismatch_returns401() throws ServletException, IOException {
        String lookupId = "tk_validLookup";
        String actualSecret = "correctSecretValue";
        String apiKeyHash = passwordEncoder.encode(actualSecret);

        Tenant tenant = Tenant.builder()
                .id(UUID.randomUUID())
                .name("Test Bank")
                .apiKeyLookupId(lookupId)
                .apiKeyHash(apiKeyHash)
                .status(TenantStatus.ACTIVE)
                .build();

        when(tenantRepository.findByApiKeyLookupIdAndStatus(eq(lookupId), eq(TenantStatus.ACTIVE)))
                .thenReturn(Optional.of(tenant));

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        request.addHeader("X-Api-Key", lookupId + ".wrongSecretValue");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        assertThat(response.getStatus()).isEqualTo(401);
        verify(filterChain, never()).doFilter(any(), any());
    }

    @Test
    void doFilter_validApiKey_authenticatesAndContinuesChain() throws ServletException, IOException {
        String lookupId = "tk_validLookup";
        String secret = "correctSecretValue";
        String apiKeyHash = passwordEncoder.encode(secret);

        Tenant tenant = Tenant.builder()
                .id(UUID.randomUUID())
                .name("Test Bank")
                .apiKeyLookupId(lookupId)
                .apiKeyHash(apiKeyHash)
                .status(TenantStatus.ACTIVE)
                .build();

        when(tenantRepository.findByApiKeyLookupIdAndStatus(eq(lookupId), eq(TenantStatus.ACTIVE)))
                .thenReturn(Optional.of(tenant));

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        request.addHeader("Authorization", "Bearer " + lookupId + "." + secret);
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, filterChain);

        verify(filterChain, times(1)).doFilter(request, response);
        assertThat(request.getAttribute(TenantApiKeyFilter.TENANT_ATTRIBUTE)).isEqualTo(tenant);
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        assertThat(SecurityContextHolder.getContext().getAuthentication().getName()).isEqualTo("tenant:" + tenant.getId());
    }
}

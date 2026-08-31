package com.unacores.aigateway.security;

import com.unacores.aigateway.entity.Tenant;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class ApiLoggingFilterTest {

    private ApiLoggingFilter filter;

    @BeforeEach
    void setUp() {
        filter = new ApiLoggingFilter();
    }

    @Test
    void doFilterInternal_generatesAndSetsRequestId() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/health");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(request, response, chain);

        verify(chain, times(1)).doFilter(request, response);
        assertThat(response.getHeader(ApiLoggingFilter.REQUEST_ID_HEADER)).isNotNull();
    }

    @Test
    void doFilterInternal_preservesProvidedRequestId() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze/loan-eligibility");
        String customReqId = "req-test-12345";
        request.addHeader(ApiLoggingFilter.REQUEST_ID_HEADER, customReqId);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(request, response, chain);

        verify(chain, times(1)).doFilter(request, response);
        assertThat(response.getHeader(ApiLoggingFilter.REQUEST_ID_HEADER)).isEqualTo(customReqId);
    }

    @Test
    void doFilterInternal_logsWithTenantContext() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/v1/analyze");
        Tenant tenant = Tenant.builder()
                .id(UUID.randomUUID())
                .name("Axis Bank")
                .build();
        request.setAttribute(TenantApiKeyFilter.TENANT_ATTRIBUTE, tenant);
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.setStatus(200);
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(request, response, chain);

        verify(chain, times(1)).doFilter(request, response);
        assertThat(response.getStatus()).isEqualTo(200);
    }
}

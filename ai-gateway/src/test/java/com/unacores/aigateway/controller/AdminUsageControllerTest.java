package com.unacores.aigateway.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unacores.aigateway.dto.AnalyzeRequestDto;
import com.unacores.aigateway.dto.CreateTenantRequest;
import com.unacores.aigateway.dto.CreateTenantResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AdminUsageControllerTest {

    private static final String SERVICE_TOKEN = "dev-secret-token";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void usageLogsAndMetrics_unauthenticated_returnsUnauthorized() throws Exception {
        mockMvc.perform(get("/v1/admin/usage-logs"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/v1/admin/metrics"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/v1/admin/audit-logs"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void usageLogsAndMetrics_authenticated_returnsUsageData() throws Exception {
        // 1. Create a tenant
        CreateTenantRequest createReq = CreateTenantRequest.builder()
                .name("Axis Bank")
                .assignedPluginId("mock")
                .build();

        MvcResult createResult = mockMvc.perform(post("/v1/admin/tenants")
                        .header("X-Service-Token", SERVICE_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andReturn();

        CreateTenantResponse createRes = objectMapper.readValue(
                createResult.getResponse().getContentAsString(), CreateTenantResponse.class);

        // 2. Perform an analyze call to generate an AI usage log and tenant session
        AnalyzeRequestDto analyzeReq = AnalyzeRequestDto.builder()
                .promptId(1)
                .data(Map.of("revenue", 120000, "debt", 30000))
                .build();

        mockMvc.perform(post("/v1/analyze")
                        .header("X-Api-Key", createRes.getApiKey())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isOk());

        // 3. Query usage logs via admin API
        mockMvc.perform(get("/v1/admin/usage-logs")
                        .header("X-Service-Token", SERVICE_TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].tenantName").exists())
                .andExpect(jsonPath("$[0].inputTokens").isNumber())
                .andExpect(jsonPath("$[0].outputTokens").isNumber());

        // 4. Query metrics via admin API
        mockMvc.perform(get("/v1/admin/metrics")
                        .header("X-Service-Token", SERVICE_TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRequests").isNumber())
                .andExpect(jsonPath("$.totalTokens").isNumber())
                .andExpect(jsonPath("$.successRate").isNumber());

        // 5. Query audit logs via admin API
        mockMvc.perform(get("/v1/admin/audit-logs")
                        .header("X-Service-Token", SERVICE_TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].inputData").exists());
    }
}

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MultiTenantApiTest {

    private static final String SERVICE_TOKEN = "dev-secret-token";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void tenantLifecycleAndAnalyzeWorkflow() throws Exception {
        // 1. Create tenant via admin endpoint
        CreateTenantRequest createReq = CreateTenantRequest.builder()
                .name("HDFC Bank")
                .assignedPluginId("mock")
                .build();

        MvcResult createResult = mockMvc.perform(post("/v1/admin/tenants")
                        .header("X-Service-Token", SERVICE_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("HDFC Bank"))
                .andExpect(jsonPath("$.assignedPluginId").value("mock"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.apiKeyPrefix").exists())
                .andExpect(jsonPath("$.apiKey").exists())
                .andReturn();

        CreateTenantResponse createRes = objectMapper.readValue(
                createResult.getResponse().getContentAsString(), CreateTenantResponse.class);

        String apiKey = createRes.getApiKey();
        org.junit.jupiter.api.Assertions.assertNotNull(apiKey);
        org.junit.jupiter.api.Assertions.assertTrue(apiKey.startsWith("tk_"), "Key must start with tk_ prefix");
        org.junit.jupiter.api.Assertions.assertTrue(apiKey.contains("."), "Key must contain a dot delimiter");

        String[] keyParts = apiKey.split("\\.", 2);
        org.junit.jupiter.api.Assertions.assertEquals(2, keyParts.length);
        String lookupId = keyParts[0];
        String secret = keyParts[1];
        org.junit.jupiter.api.Assertions.assertEquals(lookupId, createRes.getApiKeyPrefix());

        // 2. List tenants — verify raw key is NOT returned
        mockMvc.perform(get("/v1/admin/tenants")
                        .header("X-Service-Token", SERVICE_TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].apiKey").doesNotExist())
                .andExpect(jsonPath("$[*].apiKeyHash").doesNotExist())
                .andExpect(jsonPath("$[?(@.name == 'HDFC Bank')].apiKeyPrefix").value(lookupId));

        // 3. Call /v1/analyze without API key -> 401
        AnalyzeRequestDto analyzeReq = AnalyzeRequestDto.builder()
                .promptId(1)
                .data(Map.of("monthlyIncome", 75000, "expenses", 25000))
                .build();

        mockMvc.perform(post("/v1/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid or missing API key (Bearer token or X-Api-Key)"));

        // 4a. Call /v1/analyze with malformed API key (no dot delimiter) -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer legacy-opaque-key-without-dot")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 4b. Call /v1/analyze with malformed API key (starts/ends with dot) -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("X-Api-Key", ".secretWithoutLookupId")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/v1/analyze")
                        .header("X-Api-Key", lookupId + ".")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 4c. Call /v1/analyze with non-existent lookupId -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer tk_nonexistent." + secret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 4d. Call /v1/analyze with wrong secret for valid lookupId -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer " + lookupId + ".wrongSecretValue")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 5. Call /v1/analyze with X-Service-Token (should fail because Service-Token is not API Key) -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("X-Service-Token", SERVICE_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 6a. Call /v1/analyze with valid Bearer token -> 200 OK
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer " + apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionId").exists())
                .andExpect(jsonPath("$.provider").value("mock"))
                .andExpect(jsonPath("$.output").exists());

        // 6b. Call /v1/analyze with valid X-Api-Key fallback -> 200 OK
        mockMvc.perform(post("/v1/analyze")
                        .header("X-Api-Key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionId").exists())
                .andExpect(jsonPath("$.provider").value("mock"))
                .andExpect(jsonPath("$.output").exists());

        // 7. Rotate API key via admin endpoint -> verify old key invalidated, new key works
        MvcResult rotateResult = mockMvc.perform(post("/v1/admin/tenants/" + createRes.getId() + "/rotate-key")
                        .header("X-Service-Token", SERVICE_TOKEN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apiKey").exists())
                .andExpect(jsonPath("$.apiKeyPrefix").exists())
                .andReturn();

        CreateTenantResponse rotateRes = objectMapper.readValue(
                rotateResult.getResponse().getContentAsString(), CreateTenantResponse.class);
        String rotatedApiKey = rotateRes.getApiKey();

        org.junit.jupiter.api.Assertions.assertNotEquals(apiKey, rotatedApiKey);
        org.junit.jupiter.api.Assertions.assertTrue(rotatedApiKey.startsWith("tk_"));
        org.junit.jupiter.api.Assertions.assertTrue(rotatedApiKey.contains("."));

        // 7a. Old API key is now rejected -> 401
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer " + apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());

        // 7b. Rotated API key works -> 200 OK
        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer " + rotatedApiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionId").exists());

        // 8. Suspend tenant and attempt analyze -> 401
        mockMvc.perform(put("/v1/admin/tenants/" + createRes.getId())
                        .header("X-Service-Token", SERVICE_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"SUSPENDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUSPENDED"));

        mockMvc.perform(post("/v1/analyze")
                        .header("Authorization", "Bearer " + rotatedApiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void analyze_invalidPromptId_returnsBadRequest() throws Exception {
        // Create active tenant
        CreateTenantRequest createReq = CreateTenantRequest.builder()
                .name("ICICI Bank")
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

        AnalyzeRequestDto analyzeReq = AnalyzeRequestDto.builder()
                .promptId(9999) // non-existent prompt template ID
                .data(Map.of("key", "value"))
                .build();

        mockMvc.perform(post("/v1/analyze")
                        .header("X-Api-Key", createRes.getApiKey())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(analyzeReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid prompt template"));
    }
}

package com.unacores.aigateway.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unacores.aigateway.dto.AnalyzeRequestDto;
import com.unacores.aigateway.dto.AnalyzeResponseDto;
import com.unacores.aigateway.entity.AiProviderConfig;
import com.unacores.aigateway.entity.AiUsageLog;
import com.unacores.aigateway.entity.PromptTemplate;
import com.unacores.aigateway.entity.Tenant;
import com.unacores.aigateway.entity.TenantSession;
import com.unacores.aigateway.exception.PromptTemplateNotFoundException;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.registry.PluginRegistry;
import com.unacores.aigateway.repository.AiUsageLogRepository;
import com.unacores.aigateway.repository.PromptTemplateRepository;
import com.unacores.aigateway.repository.TenantSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Optional;

/**
 * Orchestrates {@code POST /v1/analyze} and the dedicated per-template convenience
 * endpoints (e.g. {@code POST /v1/analyze/loan-eligibility}). Both paths converge on
 * {@link #analyzeWithTemplate(Tenant, PromptTemplate, Object)} once the template is
 * resolved - by id for the generic endpoint, by code for the dedicated ones - so the
 * actual analysis logic exists in exactly one place.
 *
 * <ol>
 *   <li>Resolve the {@link PromptTemplate} (by id or by code, depending on caller).</li>
 *   <li>Resolve the adapter via the tenant's {@code assignedPluginId} — fail loudly
 *       if the plugin is missing or unconfigured (same principle as
 *       {@code PluginRegistry.getActiveAdapter()}).</li>
 *   <li>Build the prompt from the template's system instruction and the serialized data.</li>
 *   <li>Call the adapter and attempt to parse the response as JSON.</li>
 *   <li>Record a {@link TenantSession} and an {@link AiUsageLog} row (with {@code tenantId}).</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalyzeService {

    private final PluginRegistry pluginRegistry;
    private final PromptTemplateRepository promptTemplateRepository;
    private final AiUsageLogRepository usageLogRepository;
    private final TenantSessionRepository tenantSessionRepository;
    private final ObjectMapper objectMapper;

    /** Generic entry point: POST /v1/analyze, template resolved by numeric id. */
    public AnalyzeResponseDto analyze(Tenant tenant, AnalyzeRequestDto request) {
        PromptTemplate template = promptTemplateRepository.findById(request.getPromptId())
                .orElseThrow(() -> new PromptTemplateNotFoundException(
                        "Prompt template with id=" + request.getPromptId() + " does not exist."));

        if (!template.isEnabled()) {
            throw new PromptTemplateNotFoundException(
                    "Prompt template '" + template.getCode() + "' (id=" + template.getId() + ") is disabled.");
        }

        return analyzeWithTemplate(tenant, template, request.getData());
    }

    /**
     * Dedicated per-template entry point (e.g. POST /v1/analyze/loan-eligibility calls
     * this with code="LOAN_ELIGIBILITY"). The caller doesn't need to know or send a
     * promptId at all - the endpoint itself implies which template is used.
     */
    public AnalyzeResponseDto analyzeByCode(Tenant tenant, String code, Object data) {
        PromptTemplate template = promptTemplateRepository.findByCode(code)
                .orElseThrow(() -> new PromptTemplateNotFoundException(
                        "Prompt template with code='" + code + "' does not exist. " +
                        "This is a server configuration issue, not a caller error - the endpoint " +
                        "should not exist if its backing template doesn't."));

        if (!template.isEnabled()) {
            throw new PromptTemplateNotFoundException(
                    "Prompt template '" + code + "' (id=" + template.getId() + ") is currently disabled.");
        }

        return analyzeWithTemplate(tenant, template, data);
    }

    /** Shared core logic - both entry points above converge here once a template is resolved. */
    private AnalyzeResponseDto analyzeWithTemplate(Tenant tenant, PromptTemplate template, Object data) {
        // Resolve adapter for the tenant's assigned plugin — fail loudly, no silent fallback
        String pluginId = tenant.getAssignedPluginId();
        LlmProviderAdapter adapter = pluginRegistry.getAdapter(pluginId)
                .orElseThrow(() -> new IllegalStateException(
                        "Tenant '" + tenant.getName() + "' is assigned to plugin '" + pluginId +
                        "' which is not installed."));

        if (!adapter.isConfigured()) {
            throw new IllegalStateException(
                    "Tenant '" + tenant.getName() + "' is assigned to plugin '" + pluginId +
                    "' which is installed but not properly configured (missing credentials).");
        }

        // Snapshot pricing — check adapter's custom prices first, otherwise global active config snapshot
        BigDecimal inputPricePer1k = BigDecimal.ZERO;
        BigDecimal outputPricePer1k = BigDecimal.ZERO;
        if (adapter instanceof com.unacores.aigateway.provider.impl.GenericHttpAdapter genericAdapter) {
            if (genericAdapter.getInputPricePer1k() != null) {
                inputPricePer1k = genericAdapter.getInputPricePer1k();
            }
            if (genericAdapter.getOutputPricePer1k() != null) {
                outputPricePer1k = genericAdapter.getOutputPricePer1k();
            }
        }
        if (inputPricePer1k.compareTo(BigDecimal.ZERO) == 0 && outputPricePer1k.compareTo(BigDecimal.ZERO) == 0) {
            Optional<AiProviderConfig> configSnapshot = pluginRegistry.getActiveConfig();
            inputPricePer1k = configSnapshot.map(AiProviderConfig::getInputPricePer1k).orElse(BigDecimal.ZERO);
            outputPricePer1k = configSnapshot.map(AiProviderConfig::getOutputPricePer1k).orElse(BigDecimal.ZERO);
        }

        // Build prompt
        String dataJson;
        try {
            dataJson = objectMapper.writeValueAsString(data);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Failed to serialize 'data' field: " + ex.getMessage());
        }

        String systemInstruction = template.getSystemPrompt();
        String userPrompt = "Analyze the following data:\n" + dataJson;

        // Call adapter
        LlmAdapterResponse adapterResponse;
        try {
            adapterResponse = adapter.generate(userPrompt, systemInstruction);
        } catch (Exception ex) {
            log.error("Adapter '{}' failed for tenant '{}': {}", pluginId, tenant.getName(), ex.getMessage());

            saveSession(tenant, template, dataJson, null, false, pluginId, null, 0, 0,
                    "error", ex.getMessage());

            writeUsageLog(tenant, adapterResponse(pluginId, null, 0, 0),
                    "error", ex.getMessage(), inputPricePer1k, outputPricePer1k,
                    dataJson, null);

            throw new com.unacores.aigateway.exception.AllProvidersFailedException(
                    "Plugin '" + pluginId + "' failed: " + ex.getMessage(), ex);
        }

        // Attempt JSON parse of response
        Object output;
        boolean isParsed;
        try {
            JsonNode jsonNode = objectMapper.readTree(adapterResponse.getText());
            output = jsonNode;
            isParsed = true;
        } catch (JsonProcessingException ex) {
            output = adapterResponse.getText();
            isParsed = false;
        }

        // Record session
        TenantSession session = saveSession(tenant, template, dataJson, adapterResponse.getText(),
                isParsed, adapterResponse.getProvider(), adapterResponse.getModel(),
                adapterResponse.getInputTokens(), adapterResponse.getOutputTokens(),
                "success", null);

        // Write usage log with tenantId, including the request data and AI response for auditability
        writeUsageLog(tenant, adapterResponse, "success", null, inputPricePer1k, outputPricePer1k,
                dataJson, adapterResponse.getText());

        return AnalyzeResponseDto.builder()
                .sessionId(session.getId())
                .output(output)
                .parsed(isParsed)
                .provider(adapterResponse.getProvider())
                .model(adapterResponse.getModel())
                .inputTokens(adapterResponse.getInputTokens())
                .outputTokens(adapterResponse.getOutputTokens())
                .totalTokens(adapterResponse.getTotalTokens())
                .build();
    }

    private TenantSession saveSession(Tenant tenant, PromptTemplate template, String inputData,
                                       String outputData, boolean isParsed, String provider,
                                       String model, long inputTokens, long outputTokens,
                                       String status, String errorMessage) {
        try {
            TenantSession session = TenantSession.builder()
                    .tenantId(tenant.getId())
                    .promptTemplateId(template.getId())
                    .inputData(inputData)
                    .outputData(outputData)
                    .isParsed(isParsed)
                    .provider(provider)
                    .model(model)
                    .inputTokens(inputTokens)
                    .outputTokens(outputTokens)
                    .status(status)
                    .errorMessage(errorMessage)
                    .build();

            session = tenantSessionRepository.save(session);
            log.debug("Tenant session saved: sessionId={}, tenantId={}, status={}",
                    session.getId(), tenant.getId(), status);
            return session;
        } catch (Exception ex) {
            log.error("Failed to save tenant session — analyze response is unaffected: {}", ex.getMessage());
            return TenantSession.builder().build();
        }
    }

    private void writeUsageLog(Tenant tenant, LlmAdapterResponse response,
                                String status, String errorMessage,
                                BigDecimal inputPricePer1k, BigDecimal outputPricePer1k,
                                String requestData, String responseData) {
        try {
            BigDecimal inputCost = CostCalculator.computeInputCost(response.getInputTokens(), inputPricePer1k);
            BigDecimal outputCost = CostCalculator.computeOutputCost(response.getOutputTokens(), outputPricePer1k);
            BigDecimal totalCost = inputCost.add(outputCost);

            AiUsageLog logRow = AiUsageLog.builder()
                    .callerService("tenant:" + tenant.getName())
                    .callerUserId(tenant.getId().toString())
                    .tenantId(tenant.getId())
                    .provider(response.getProvider())
                    .model(response.getModel())
                    .inputTokens(response.getInputTokens())
                    .outputTokens(response.getOutputTokens())
                    .inputCost(inputCost)
                    .outputCost(outputCost)
                    .totalCost(totalCost)
                    .requestData(requestData)
                    .responseData(responseData)
                    .status(status)
                    .errorMessage(errorMessage)
                    .build();

            usageLogRepository.save(logRow);
            log.debug("Usage log written for tenant: tenantId={}, provider={}, totalCost={}",
                    tenant.getId(), response.getProvider(), totalCost);
        } catch (Exception ex) {
            log.error("Failed to write usage log row — analyze response is unaffected: {}", ex.getMessage());
        }
    }

    private LlmAdapterResponse adapterResponse(String provider, String model,
                                                 long inputTokens, long outputTokens) {
        return LlmAdapterResponse.builder()
                .provider(provider)
                .model(model != null ? model : provider)
                .inputTokens(inputTokens)
                .outputTokens(outputTokens)
                .totalTokens(inputTokens + outputTokens)
                .text("")
                .build();
    }
}

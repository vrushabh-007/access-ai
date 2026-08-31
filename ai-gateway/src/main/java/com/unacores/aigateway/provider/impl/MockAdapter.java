package com.unacores.aigateway.provider.impl;

import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.TokenEstimator;

import java.util.Collections;
import java.util.List;

@org.springframework.stereotype.Component
public class MockAdapter implements LlmProviderAdapter {

    public static final String MOCK_PROVIDER_ID = "mock";
    public static final String MOCK_DISPLAY_NAME = "Mock AI Provider";
    public static final String MOCK_MODEL = "mock-model-v1";

    @Override
    public String getProviderId() {
        return MOCK_PROVIDER_ID;
    }

    @Override
    public String getDisplayName() {
        return MOCK_DISPLAY_NAME;
    }

    @Override
    public List<String> getRequiredConfigFields() {
        return Collections.emptyList();
    }

    @Override
    public boolean isConfigured() {
        return true;
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        String responseText = "Mock AI response: Grounded analysis response generated for prompt: " +
                (prompt != null && prompt.length() > 50 ? prompt.substring(0, 50) + "..." : prompt);

        String fullInput = (systemInstruction != null ? systemInstruction : "") + (prompt != null ? prompt : "");
        long inputTokens = TokenEstimator.estimateTokens(fullInput);
        long outputTokens = TokenEstimator.estimateTokens(responseText);

        return LlmAdapterResponse.builder()
                .text(responseText)
                .provider(MOCK_PROVIDER_ID)
                .model(MOCK_MODEL)
                .inputTokens(inputTokens)
                .outputTokens(outputTokens)
                .totalTokens(inputTokens + outputTokens)
                .build();
    }
}

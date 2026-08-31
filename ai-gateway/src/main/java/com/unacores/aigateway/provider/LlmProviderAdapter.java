package com.unacores.aigateway.provider;

import java.util.List;

public interface LlmProviderAdapter {
    String getProviderId();
    String getDisplayName();
    List<String> getRequiredConfigFields();
    LlmAdapterResponse generate(String prompt, String systemInstruction);

    default boolean isConfigured() {
        return true;
    }
}

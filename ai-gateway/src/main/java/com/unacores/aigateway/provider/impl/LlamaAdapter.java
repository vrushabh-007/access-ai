package com.unacores.aigateway.provider.impl;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unacores.aigateway.config.ProviderProperties;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.TokenEstimator;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class LlamaAdapter implements LlmProviderAdapter {

    public static final String PROVIDER_ID = "llama";
    public static final String DISPLAY_NAME = "Local Model (Llama)";

    private final ProviderProperties providerProperties;
    private final WebClient.Builder webClientBuilder;

    @Override
    public String getProviderId() {
        return PROVIDER_ID;
    }

    @Override
    public String getDisplayName() {
        return DISPLAY_NAME;
    }

    @Override
    public List<String> getRequiredConfigFields() {
        return List.of("baseUrl", "model");
    }

    @Override
    public boolean isConfigured() {
        String baseUrl = providerProperties.getLlama().getBaseUrl();
        return baseUrl != null && !baseUrl.isBlank();
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        if (!isConfigured()) {
            throw new IllegalStateException("Llama provider is not configured. Missing base URL.");
        }

        ProviderProperties.LlamaProperties config = providerProperties.getLlama();
        String baseUrl = config.getBaseUrl().endsWith("/")
                ? config.getBaseUrl().substring(0, config.getBaseUrl().length() - 1)
                : config.getBaseUrl();
        String url = baseUrl + "/api/generate";

        LlamaRequest request = new LlamaRequest();
        request.setModel(config.getModel());
        request.setPrompt(prompt);
        request.setSystem(systemInstruction);
        request.setStream(false);

        try {
            WebClient webClient = webClientBuilder.build();
            LlamaResponse response = webClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(LlamaResponse.class)
                    .block(Duration.ofSeconds(config.getTimeoutSeconds()));

            if (response == null) {
                throw new RuntimeException("Received null response from Llama provider.");
            }

            String text = response.getResponse() != null ? response.getResponse() : response.getText();
            if (text == null && response.getChoices() != null && !response.getChoices().isEmpty()) {
                text = response.getChoices().get(0).getText();
            }
            if (text == null) {
                text = "";
            }

            long inputTokens = 0;
            long outputTokens = 0;

            // Try Ollama style token counts first
            if (response.getPromptEvalCount() > 0) {
                inputTokens = response.getPromptEvalCount();
            }
            if (response.getEvalCount() > 0) {
                outputTokens = response.getEvalCount();
            }

            // Fall back to OpenAI style usage if present
            if (inputTokens <= 0 && response.getUsage() != null) {
                inputTokens = response.getUsage().getPromptTokens();
                outputTokens = response.getUsage().getCompletionTokens();
            }

            // Fall back to TokenEstimator if missing
            if (inputTokens <= 0) {
                String fullInput = (systemInstruction != null ? systemInstruction : "") + prompt;
                inputTokens = TokenEstimator.estimateTokens(fullInput);
            }
            if (outputTokens <= 0) {
                outputTokens = TokenEstimator.estimateTokens(text);
            }

            return LlmAdapterResponse.builder()
                    .text(text)
                    .provider(PROVIDER_ID)
                    .model(config.getModel())
                    .inputTokens(inputTokens)
                    .outputTokens(outputTokens)
                    .totalTokens(inputTokens + outputTokens)
                    .build();
        } catch (Exception e) {
            log.error("Failed to generate response from Llama: {}", e.getMessage(), e);
            throw new RuntimeException("Llama generation failed: " + e.getMessage(), e);
        }
    }

    @Data
    public static class LlamaRequest {
        private String model;
        private String prompt;
        private String system;
        private boolean stream;
    }

    @Data
    public static class LlamaResponse {
        private String response;
        private String text;

        @JsonProperty("prompt_eval_count")
        private long promptEvalCount;

        @JsonProperty("eval_count")
        private long evalCount;

        private List<Choice> choices;
        private Usage usage;

        @Data
        public static class Choice {
            private String text;
        }

        @Data
        public static class Usage {
            @JsonProperty("prompt_tokens")
            private long promptTokens;

            @JsonProperty("completion_tokens")
            private long completionTokens;
        }
    }
}

package com.unacores.aigateway.provider.impl;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unacores.aigateway.config.ProviderProperties;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.TokenEstimator;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class GroqAdapter implements LlmProviderAdapter {

    public static final String PROVIDER_ID = "groq";
    public static final String DISPLAY_NAME = "Groq";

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
        return List.of("apiKey", "model", "baseUrl");
    }

    @Override
    public boolean isConfigured() {
        String apiKey = providerProperties.getGroq().getApiKey();
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        if (!isConfigured()) {
            throw new IllegalStateException("Groq provider is not configured. Missing API key.");
        }

        ProviderProperties.GroqProperties config = providerProperties.getGroq();
        String baseUrl = config.getBaseUrl().endsWith("/")
                ? config.getBaseUrl().substring(0, config.getBaseUrl().length() - 1)
                : config.getBaseUrl();
        String url = baseUrl + "/chat/completions";

        List<GroqMessage> messages = new ArrayList<>();
        if (systemInstruction != null && !systemInstruction.isBlank()) {
            messages.add(new GroqMessage("system", systemInstruction));
        }
        messages.add(new GroqMessage("user", prompt));

        GroqRequest requestPayload = new GroqRequest();
        requestPayload.setModel(config.getModel());
        requestPayload.setMessages(messages);

        try {
            WebClient webClient = webClientBuilder.build();
            GroqResponse response = webClient.post()
                    .uri(url)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + config.getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestPayload)
                    .retrieve()
                    .bodyToMono(GroqResponse.class)
                    .block(Duration.ofSeconds(config.getTimeoutSeconds()));

            if (response == null || response.getChoices() == null || response.getChoices().isEmpty()) {
                throw new RuntimeException("Received empty response from Groq provider.");
            }

            String content = response.getChoices().get(0).getMessage().getContent();
            long inputTokens = 0;
            long outputTokens = 0;

            if (response.getUsage() != null) {
                inputTokens = response.getUsage().getPromptTokens();
                outputTokens = response.getUsage().getCompletionTokens();
            }

            if (inputTokens <= 0) {
                String fullInput = (systemInstruction != null ? systemInstruction : "") + prompt;
                inputTokens = TokenEstimator.estimateTokens(fullInput);
            }
            if (outputTokens <= 0) {
                outputTokens = TokenEstimator.estimateTokens(content);
            }

            return LlmAdapterResponse.builder()
                    .text(content)
                    .provider(PROVIDER_ID)
                    .model(config.getModel())
                    .inputTokens(inputTokens)
                    .outputTokens(outputTokens)
                    .totalTokens(inputTokens + outputTokens)
                    .build();
        } catch (Exception e) {
            log.error("Failed to generate response from Groq: {}", e.getMessage(), e);
            throw new RuntimeException("Groq generation failed: " + e.getMessage(), e);
        }
    }

    @Data
    public static class GroqRequest {
        private String model;
        private List<GroqMessage> messages;
    }

    @Data
    @RequiredArgsConstructor
    public static class GroqMessage {
        private final String role;
        private final String content;
    }

    @Data
    public static class GroqResponse {
        private List<Choice> choices;
        private Usage usage;

        @Data
        public static class Choice {
            private GroqMessage message;
        }

        @Data
        public static class Usage {
            @JsonProperty("prompt_tokens")
            private long promptTokens;

            @JsonProperty("completion_tokens")
            private long completionTokens;

            @JsonProperty("total_tokens")
            private long totalTokens;
        }
    }
}

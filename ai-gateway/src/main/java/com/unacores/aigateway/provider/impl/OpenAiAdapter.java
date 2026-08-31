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
public class OpenAiAdapter implements LlmProviderAdapter {

    public static final String PROVIDER_ID = "openai";
    public static final String DISPLAY_NAME = "OpenAI";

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
        String apiKey = providerProperties.getOpenai().getApiKey();
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        if (!isConfigured()) {
            throw new IllegalStateException("OpenAI provider is not configured. Missing API key.");
        }

        ProviderProperties.OpenAiProperties config = providerProperties.getOpenai();
        String baseUrl = config.getBaseUrl().endsWith("/")
                ? config.getBaseUrl().substring(0, config.getBaseUrl().length() - 1)
                : config.getBaseUrl();
        String url = baseUrl + "/chat/completions";

        List<OpenAiMessage> messages = new ArrayList<>();
        if (systemInstruction != null && !systemInstruction.isBlank()) {
            messages.add(new OpenAiMessage("system", systemInstruction));
        }
        messages.add(new OpenAiMessage("user", prompt));

        OpenAiRequest requestPayload = new OpenAiRequest();
        requestPayload.setModel(config.getModel());
        requestPayload.setMessages(messages);

        try {
            WebClient webClient = webClientBuilder.build();
            OpenAiResponse response = webClient.post()
                    .uri(url)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + config.getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestPayload)
                    .retrieve()
                    .bodyToMono(OpenAiResponse.class)
                    .block(Duration.ofSeconds(config.getTimeoutSeconds()));

            if (response == null || response.getChoices() == null || response.getChoices().isEmpty()) {
                throw new RuntimeException("Received empty response from OpenAI provider.");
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
            log.error("Failed to generate response from OpenAI: {}", e.getMessage(), e);
            throw new RuntimeException("OpenAI generation failed: " + e.getMessage(), e);
        }
    }

    @Data
    public static class OpenAiRequest {
        private String model;
        private List<OpenAiMessage> messages;
    }

    @Data
    @RequiredArgsConstructor
    public static class OpenAiMessage {
        private final String role;
        private final String content;
    }

    @Data
    public static class OpenAiResponse {
        private List<Choice> choices;
        private Usage usage;

        @Data
        public static class Choice {
            private OpenAiMessage message;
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

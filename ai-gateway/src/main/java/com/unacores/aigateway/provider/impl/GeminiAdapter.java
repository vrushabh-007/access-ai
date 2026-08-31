package com.unacores.aigateway.provider.impl;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unacores.aigateway.config.ProviderProperties;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.TokenEstimator;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class GeminiAdapter implements LlmProviderAdapter {

    public static final String PROVIDER_ID = "gemini";
    public static final String DISPLAY_NAME = "Google Gemini";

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
        return List.of("apiKey", "model");
    }

    @Override
    public boolean isConfigured() {
        String apiKey = providerProperties.getGemini().getApiKey();
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        if (!isConfigured()) {
            throw new IllegalStateException("Gemini provider is not configured. Missing API key.");
        }

        ProviderProperties.GeminiProperties config = providerProperties.getGemini();
        String url = String.format("%s/models/%s:generateContent?key=%s",
                config.getBaseUrl(), config.getModel(), config.getApiKey());

        GeminiRequest request = new GeminiRequest();
        request.setContents(List.of(new GeminiContent("user", List.of(new GeminiPart(prompt)))));
        if (systemInstruction != null && !systemInstruction.isBlank()) {
            request.setSystemInstruction(new GeminiContent(null, List.of(new GeminiPart(systemInstruction))));
        }

        try {
            WebClient webClient = webClientBuilder.build();
            GeminiResponse response = webClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(GeminiResponse.class)
                    .retryWhen(Retry.backoff(3, Duration.ofSeconds(1))
                            .filter(this::is429TooManyRequests)
                            .onRetryExhaustedThrow((spec, signal) -> signal.failure()))
                    .block(Duration.ofSeconds(config.getTimeoutSeconds()));

            if (response == null || response.getCandidates() == null || response.getCandidates().isEmpty()) {
                throw new RuntimeException("Received empty response from Gemini provider.");
            }

            String text = response.getCandidates().get(0).getContent().getParts().get(0).getText();
            long inputTokens = 0;
            long outputTokens = 0;

            if (response.getUsageMetadata() != null) {
                inputTokens = response.getUsageMetadata().getPromptTokenCount();
                outputTokens = response.getUsageMetadata().getCandidatesTokenCount();
            }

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
            log.error("Failed to generate response from Gemini: {}", e.getMessage(), e);
            throw new RuntimeException("Gemini generation failed: " + e.getMessage(), e);
        }
    }

    private boolean is429TooManyRequests(Throwable throwable) {
        if (throwable instanceof WebClientResponseException ex) {
            return ex.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS;
        }
        return false;
    }

    @Data
    public static class GeminiRequest {
        private List<GeminiContent> contents;
        private GeminiContent systemInstruction;
    }

    @Data
    @RequiredArgsConstructor
    public static class GeminiContent {
        private final String role;
        private final List<GeminiPart> parts;
    }

    @Data
    @RequiredArgsConstructor
    public static class GeminiPart {
        private final String text;
    }

    @Data
    public static class GeminiResponse {
        private List<Candidate> candidates;
        private UsageMetadata usageMetadata;

        @Data
        public static class Candidate {
            private GeminiContent content;
        }

        @Data
        public static class UsageMetadata {
            @JsonProperty("promptTokenCount")
            private long promptTokenCount;

            @JsonProperty("candidatesTokenCount")
            private long candidatesTokenCount;

            @JsonProperty("totalTokenCount")
            private long totalTokenCount;
        }
    }
}

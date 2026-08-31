package com.unacores.aigateway.provider.impl;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.node.TextNode;
import com.unacores.aigateway.entity.AiPluginInstance;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.RequestFormat;
import com.unacores.aigateway.provider.TokenEstimator;
import com.unacores.aigateway.security.SecretsManager;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Single adapter implementation that is parameterized per {@link AiPluginInstance}.
 * One instance is constructed per enabled AiPluginInstance row at registry load time —
 * it is NOT a fixed Spring bean. Both OPENAI_CHAT_COMPLETIONS and CUSTOM_JSON_PATH
 * request formats are handled here; nothing else in the codebase should branch on
 * whether a plugin id starts with "custom:".
 */
@Slf4j
public class GenericHttpAdapter implements LlmProviderAdapter {

    private static final String PROVIDER_ID_PREFIX = "custom:";
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final AiPluginInstance instance;
    private final SecretsManager secretsManager;
    private final WebClient.Builder webClientBuilder;

    public GenericHttpAdapter(AiPluginInstance instance, SecretsManager secretsManager,
                              WebClient.Builder webClientBuilder) {
        this.instance = instance;
        this.secretsManager = secretsManager;
        this.webClientBuilder = webClientBuilder;
    }

    @Override
    public String getProviderId() {
        return PROVIDER_ID_PREFIX + instance.getInstanceKey();
    }

    @Override
    public String getDisplayName() {
        return instance.getDisplayName();
    }

    @Override
    public List<String> getRequiredConfigFields() {
        return List.of("baseUrl", "model", "apiKey");
    }

    public java.math.BigDecimal getInputPricePer1k() {
        return instance.getInputPricePer1k() != null ? instance.getInputPricePer1k() : java.math.BigDecimal.ZERO;
    }

    public java.math.BigDecimal getOutputPricePer1k() {
        return instance.getOutputPricePer1k() != null ? instance.getOutputPricePer1k() : java.math.BigDecimal.ZERO;
    }

    @Override
    public boolean isConfigured() {
        if (!instance.isEnabled()) {
            return false;
        }
        String secretRef = instance.getApiKeySecretRef();
        if (secretRef == null || secretRef.isBlank()) {
            return true; // No auth required for this instance
        }
        String resolvedKey = secretsManager.retrieve(secretRef);
        return resolvedKey != null && !resolvedKey.isBlank();
    }

    @Override
    public LlmAdapterResponse generate(String prompt, String systemInstruction) {
        if (instance.getRequestFormat() == RequestFormat.OPENAI_CHAT_COMPLETIONS) {
            return generateOpenAiStyle(prompt, systemInstruction);
        } else {
            return generateCustomJsonPath(prompt, systemInstruction);
        }
    }

    private LlmAdapterResponse generateOpenAiStyle(String prompt, String systemInstruction) {
        String url = buildUrl("/chat/completions");
        List<Map<String, String>> messages = new ArrayList<>();
        if (systemInstruction != null && !systemInstruction.isBlank()) {
            messages.add(Map.of("role", "system", "content", systemInstruction));
        }
        messages.add(Map.of("role", "user", "content", prompt));

        Map<String, Object> requestBody = Map.of("model", instance.getModel(), "messages", messages);

        try {
            WebClient webClient = buildWebClient();
            OpenAiStyleResponse response = webClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(OpenAiStyleResponse.class)
                    .block(Duration.ofSeconds(getTimeoutSeconds()));

            if (response == null || response.getChoices() == null || response.getChoices().isEmpty()) {
                throw new RuntimeException("Empty response from custom provider: " + instance.getInstanceKey());
            }

            String text = response.getChoices().get(0).getMessage() != null
                    ? response.getChoices().get(0).getMessage().getContentAsString()
                    : "";
            long inputTokens = 0;
            long outputTokens = 0;

            if (response.getUsage() != null) {
                inputTokens = response.getUsage().getPromptTokens();
                outputTokens = response.getUsage().getCompletionTokens();
            }
            if (inputTokens <= 0) {
                inputTokens = TokenEstimator.estimateTokens((systemInstruction != null ? systemInstruction : "") + prompt);
            }
            if (outputTokens <= 0) {
                outputTokens = TokenEstimator.estimateTokens(text);
            }

            return LlmAdapterResponse.builder()
                    .text(text)
                    .provider(getProviderId())
                    .model(instance.getModel())
                    .inputTokens(inputTokens)
                    .outputTokens(outputTokens)
                    .totalTokens(inputTokens + outputTokens)
                    .build();
        } catch (Exception e) {
            log.error("GenericHttpAdapter [{}] (OPENAI_CHAT_COMPLETIONS) failed: {}", instance.getInstanceKey(), e.getMessage(), e);
            throw new RuntimeException("Custom provider generation failed [" + instance.getInstanceKey() + "]: " + e.getMessage(), e);
        }
    }

    private LlmAdapterResponse generateCustomJsonPath(String prompt, String systemInstruction) {
        String template = instance.getRequestTemplateJson();
        if (template == null || template.isBlank()) {
            throw new IllegalStateException("CUSTOM_JSON_PATH instance [" + instance.getInstanceKey() + "] has no request template configured.");
        }

        try {
            JsonNode requestBody = buildCustomRequestBody(template, prompt, systemInstruction);
            WebClient webClient = buildWebClient();
            String rawResponse = webClient.post()
                    .uri(instance.getBaseUrl())
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(Duration.ofSeconds(getTimeoutSeconds()));

            JsonNode responseNode = OBJECT_MAPPER.readTree(rawResponse);

            String text = extractJsonPathValue(responseNode, instance.getResponseTextPath());
            long inputTokens = extractLongValue(responseNode, instance.getResponseInputTokensPath());
            long outputTokens = extractLongValue(responseNode, instance.getResponseOutputTokensPath());

            if (inputTokens <= 0) {
                inputTokens = TokenEstimator.estimateTokens((systemInstruction != null ? systemInstruction : "") + prompt);
            }
            if (outputTokens <= 0) {
                outputTokens = TokenEstimator.estimateTokens(text);
            }

            return LlmAdapterResponse.builder()
                    .text(text)
                    .provider(getProviderId())
                    .model(instance.getModel())
                    .inputTokens(inputTokens)
                    .outputTokens(outputTokens)
                    .totalTokens(inputTokens + outputTokens)
                    .build();
        } catch (Exception e) {
            log.error("GenericHttpAdapter [{}] (CUSTOM_JSON_PATH) failed: {}", instance.getInstanceKey(), e.getMessage(), e);
            throw new RuntimeException("Custom provider generation failed [" + instance.getInstanceKey() + "]: " + e.getMessage(), e);
        }
    }

    private WebClient buildWebClient() {
        WebClient.RequestHeadersSpec<?> dummy; // just to check
        WebClient.Builder builder = webClientBuilder.clone();

        // Resolve API key from secrets store and attach auth header
        String secretRef = instance.getApiKeySecretRef();
        if (secretRef != null && !secretRef.isBlank()) {
            String apiKey = secretsManager.retrieve(secretRef);
            if (apiKey != null && !apiKey.isBlank()) {
                String headerName = instance.getAuthHeaderName() != null ? instance.getAuthHeaderName() : HttpHeaders.AUTHORIZATION;
                String template = instance.getAuthHeaderValueTemplate() != null
                        ? instance.getAuthHeaderValueTemplate()
                        : "Bearer {apiKey}";
                String headerValue = template.replace("{apiKey}", apiKey);
                builder = builder.defaultHeader(headerName, headerValue);
            }
        }

        // Extra headers if configured
        if (instance.getExtraHeadersJson() != null && !instance.getExtraHeadersJson().isBlank()) {
            try {
                Map<String, String> extraHeaders = OBJECT_MAPPER.readValue(
                        instance.getExtraHeadersJson(), new TypeReference<>() {});
                for (Map.Entry<String, String> entry : extraHeaders.entrySet()) {
                    builder = builder.defaultHeader(entry.getKey(), entry.getValue());
                }
            } catch (Exception e) {
                log.warn("Could not parse extraHeadersJson for instance [{}]: {}", instance.getInstanceKey(), e.getMessage());
            }
        }

        return builder.build();
    }

    private String buildUrl(String path) {
        String base = instance.getBaseUrl();
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + path;
    }

    private int getTimeoutSeconds() {
        return instance.getTimeoutSeconds() != null ? instance.getTimeoutSeconds() : 60;
    }

    private String extractJsonPathValue(JsonNode node, String dotPath) {
        if (dotPath == null || dotPath.isBlank() || node == null) {
            return "";
        }
        String[] parts = dotPath.split("\\.");
        JsonNode current = node;
        for (String part : parts) {
            if (current == null || current.isMissingNode()) {
                return "";
            }
            // Handle array index e.g. choices[0]
            if (part.contains("[")) {
                String fieldName = part.substring(0, part.indexOf('['));
                int index = Integer.parseInt(part.substring(part.indexOf('[') + 1, part.indexOf(']')));
                current = current.path(fieldName).path(index);
            } else {
                current = current.path(part);
            }
        }
        return current != null && !current.isMissingNode() ? current.asText("") : "";
    }

    private long extractLongValue(JsonNode node, String dotPath) {
        String value = extractJsonPathValue(node, dotPath);
        if (value == null || value.isBlank()) {
            return 0;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    public static JsonNode buildCustomRequestBody(String template, String prompt, String systemInstruction) throws JsonProcessingException {
        if (template == null || template.isBlank()) {
            throw new IllegalArgumentException("request template cannot be blank");
        }

        JsonNode parsed = OBJECT_MAPPER.readTree(template);
        return replaceTemplatePlaceholders(parsed, prompt, systemInstruction);
    }

    private static JsonNode replaceTemplatePlaceholders(JsonNode node, String prompt, String systemInstruction) {
        if (node == null) {
            return null;
        }

        if (node.isObject()) {
            ObjectNode objectNode = (ObjectNode) node;
            objectNode.fields().forEachRemaining(entry -> {
                objectNode.replace(entry.getKey(), replaceTemplatePlaceholders(entry.getValue(), prompt, systemInstruction));
            });
            return objectNode;
        }

        if (node.isArray()) {
            ArrayNode arrayNode = (ArrayNode) node;
            for (int i = 0; i < arrayNode.size(); i++) {
                arrayNode.set(i, replaceTemplatePlaceholders(arrayNode.get(i), prompt, systemInstruction));
            }
            return arrayNode;
        }

        if (node.isTextual()) {
            String value = node.asText();
            String rendered = value
                    .replace("{prompt}", prompt == null ? "" : prompt)
                    .replace("{systemInstruction}", systemInstruction == null ? "" : systemInstruction);
            return new TextNode(rendered);
        }

        return node;
    }

    // --- Response shapes for OPENAI_CHAT_COMPLETIONS ---

    @Data
    public static class OpenAiStyleResponse {
        private List<Choice> choices;
        private Usage usage;

        @Data
        public static class Choice {
            private Message message;
        }

        @Data
        public static class Message {
            private String role;
            private JsonNode content;

            public String getContentAsString() {
                if (content == null || content.isNull()) {
                    return "";
                }
                if (content.isTextual()) {
                    return content.asText();
                }
                if (content.isArray()) {
                    StringBuilder sb = new StringBuilder();
                    for (JsonNode item : content) {
                        if (item.has("text")) {
                            sb.append(item.get("text").asText());
                        } else if (item.isTextual()) {
                            sb.append(item.asText());
                        }
                    }
                    return sb.toString();
                }
                return content.toString();
            }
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

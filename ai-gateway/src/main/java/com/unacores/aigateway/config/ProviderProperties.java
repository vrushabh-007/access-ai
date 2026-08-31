package com.unacores.aigateway.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "ai-gateway.providers")
public class ProviderProperties {

    private OpenAiProperties openai = new OpenAiProperties();
    private GeminiProperties gemini = new GeminiProperties();
    private LlamaProperties llama = new LlamaProperties();
    private GroqProperties groq = new GroqProperties();

    @Data
    public static class OpenAiProperties {
        private String apiKey;
        private String model = "gpt-4o-mini";
        private String baseUrl = "https://api.openai.com/v1";
        private int timeoutSeconds = 30;
    }

    @Data
    public static class GeminiProperties {
        private String apiKey;
        private String model = "gemini-1.5-flash";
        private String baseUrl = "https://generativelanguage.googleapis.com/v1beta";
        private int timeoutSeconds = 30;
    }

    @Data
    public static class LlamaProperties {
        private String baseUrl = "http://localhost:11434";
        private String model = "llama3";
        private int timeoutSeconds = 60;
    }

    @Data
    public static class GroqProperties {
        private String apiKey;
        private String model = "llama-3.3-70b-versatile";
        private String baseUrl = "https://api.groq.com/openai/v1";
        private int timeoutSeconds = 30;
    }
}

package com.unacores.aigateway.provider;

public enum RequestFormat {
    /**
     * POST {baseUrl}/chat/completions using OpenAI's chat completions request/response
     * shape. Covers OpenAI, Groq, Together, Fireworks, Azure OpenAI (openai-compatible),
     * DeepSeek, and most self-hosted servers running in OpenAI-compatible mode.
     */
    OPENAI_CHAT_COMPLETIONS,

    /**
     * Escape hatch for providers whose API doesn't fit the standard OpenAI shape.
     * The admin supplies an explicit JSON request template (with {prompt} and
     * {systemInstruction} placeholders) and JSONPath expressions for the response fields.
     */
    CUSTOM_JSON_PATH
}

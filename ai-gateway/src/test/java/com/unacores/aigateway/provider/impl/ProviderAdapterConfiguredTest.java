package com.unacores.aigateway.provider.impl;

import com.unacores.aigateway.config.ProviderProperties;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Automated unit tests for isConfigured() on all four real provider adapters.
 * Phase 2 criterion: with no key set, isConfigured() returns false.
 *
 * These tests never load a Spring context and never make a network call —
 * safe to run in CI with zero real credentials.
 */
class ProviderAdapterConfiguredTest {

    // --- OpenAI ---

    @Test
    void openAiAdapter_isNotConfigured_whenApiKeyIsNull() {
        ProviderProperties props = new ProviderProperties();
        props.getOpenai().setApiKey(null);
        OpenAiAdapter adapter = new OpenAiAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void openAiAdapter_isNotConfigured_whenApiKeyIsBlank() {
        ProviderProperties props = new ProviderProperties();
        props.getOpenai().setApiKey("   ");
        OpenAiAdapter adapter = new OpenAiAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void openAiAdapter_isConfigured_whenApiKeyIsPresent() {
        ProviderProperties props = new ProviderProperties();
        props.getOpenai().setApiKey("sk-test-key");
        OpenAiAdapter adapter = new OpenAiAdapter(props, null);

        assertThat(adapter.isConfigured()).isTrue();
    }

    @Test
    void openAiAdapter_generate_throwsIllegalState_whenNotConfigured() {
        ProviderProperties props = new ProviderProperties();
        props.getOpenai().setApiKey(null);
        OpenAiAdapter adapter = new OpenAiAdapter(props, null);

        assertThatThrownBy(() -> adapter.generate("Hello", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("OpenAI provider is not configured");
    }

    // --- Gemini ---

    @Test
    void geminiAdapter_isNotConfigured_whenApiKeyIsNull() {
        ProviderProperties props = new ProviderProperties();
        props.getGemini().setApiKey(null);
        GeminiAdapter adapter = new GeminiAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void geminiAdapter_isNotConfigured_whenApiKeyIsBlank() {
        ProviderProperties props = new ProviderProperties();
        props.getGemini().setApiKey("");
        GeminiAdapter adapter = new GeminiAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void geminiAdapter_isConfigured_whenApiKeyIsPresent() {
        ProviderProperties props = new ProviderProperties();
        props.getGemini().setApiKey("AIza-test-key");
        GeminiAdapter adapter = new GeminiAdapter(props, null);

        assertThat(adapter.isConfigured()).isTrue();
    }

    @Test
    void geminiAdapter_generate_throwsIllegalState_whenNotConfigured() {
        ProviderProperties props = new ProviderProperties();
        props.getGemini().setApiKey(null);
        GeminiAdapter adapter = new GeminiAdapter(props, null);

        assertThatThrownBy(() -> adapter.generate("Hello", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Gemini provider is not configured");
    }

    // --- Groq ---

    @Test
    void groqAdapter_isNotConfigured_whenApiKeyIsNull() {
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey(null);
        GroqAdapter adapter = new GroqAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void groqAdapter_isNotConfigured_whenApiKeyIsBlank() {
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey("");
        GroqAdapter adapter = new GroqAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void groqAdapter_isConfigured_whenApiKeyIsPresent() {
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey("gsk_test-key");
        GroqAdapter adapter = new GroqAdapter(props, null);

        assertThat(adapter.isConfigured()).isTrue();
    }

    @Test
    void groqAdapter_generate_throwsIllegalState_whenNotConfigured() {
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey(null);
        GroqAdapter adapter = new GroqAdapter(props, null);

        assertThatThrownBy(() -> adapter.generate("Hello", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Groq provider is not configured");
    }

    // --- Llama (key-less — configured by baseUrl presence, not an API key) ---

    @Test
    void llamaAdapter_isNotConfigured_whenBaseUrlIsNull() {
        ProviderProperties props = new ProviderProperties();
        props.getLlama().setBaseUrl(null);
        LlamaAdapter adapter = new LlamaAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void llamaAdapter_isNotConfigured_whenBaseUrlIsBlank() {
        ProviderProperties props = new ProviderProperties();
        props.getLlama().setBaseUrl("   ");
        LlamaAdapter adapter = new LlamaAdapter(props, null);

        assertThat(adapter.isConfigured()).isFalse();
    }

    @Test
    void llamaAdapter_isConfigured_whenBaseUrlIsPresent() {
        ProviderProperties props = new ProviderProperties();
        props.getLlama().setBaseUrl("http://localhost:11434");
        LlamaAdapter adapter = new LlamaAdapter(props, null);

        assertThat(adapter.isConfigured()).isTrue();
    }

    @Test
    void llamaAdapter_generate_throwsIllegalState_whenNotConfigured() {
        ProviderProperties props = new ProviderProperties();
        props.getLlama().setBaseUrl(null);
        LlamaAdapter adapter = new LlamaAdapter(props, null);

        assertThatThrownBy(() -> adapter.generate("Hello", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Llama provider is not configured");
    }
}

package com.unacores.aigateway.provider.impl;

import com.unacores.aigateway.config.ProviderProperties;
import com.unacores.aigateway.provider.LlmAdapterResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.web.reactive.function.client.WebClient;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Real integration test for GroqAdapter.
 *
 * This test only runs when GROQ_API_KEY is set in the environment.
 * It makes an actual network call to api.groq.com and asserts that:
 *   - the response text is non-null and non-blank
 *   - inputTokens and outputTokens are positive numbers from the real API
 *   - totalTokens equals their sum
 *
 * Never runs in CI (where GROQ_API_KEY is absent). Satisfies Phase 2's
 * manual verification criterion: "real completion with real token counts."
 *
 * No Spring context is loaded — GroqAdapter only needs ProviderProperties
 * and a WebClient.Builder, both constructed directly here.
 */
@EnabledIfEnvironmentVariable(named = "GROQ_API_KEY", matches = ".+")
class GroqAdapterRealApiTest {

    private GroqAdapter buildAdapter() {
        String apiKey = System.getenv("GROQ_API_KEY");
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey(apiKey);
        // Use the real Groq endpoint defaults from ProviderProperties
        return new GroqAdapter(props, WebClient.builder());
    }

    @Test
    void isConfigured_trueWhenKeyIsSetViaEnvironmentVariable() {
        assertThat(buildAdapter().isConfigured()).isTrue();
    }

    @Test
    void generate_returnsNonNullNonBlankText() {
        LlmAdapterResponse response = buildAdapter().generate(
                "Say hello in exactly one sentence.",
                "You are a concise financial assistant."
        );

        assertThat(response.getText()).isNotNull().isNotBlank();
    }

    @Test
    void generate_returnsPositiveInputTokensFromRealApi() {
        LlmAdapterResponse response = buildAdapter().generate(
                "Say hello in exactly one sentence.",
                "You are a concise financial assistant."
        );

        // Tokens must come from the real Groq usage field, not from TokenEstimator padding
        assertThat(response.getInputTokens())
                .as("inputTokens must be a real positive value from the Groq API usage field")
                .isGreaterThan(0);
    }

    @Test
    void generate_returnsPositiveOutputTokensFromRealApi() {
        LlmAdapterResponse response = buildAdapter().generate(
                "Say hello in exactly one sentence.",
                "You are a concise financial assistant."
        );

        assertThat(response.getOutputTokens())
                .as("outputTokens must be a real positive value from the Groq API usage field")
                .isGreaterThan(0);
    }

    @Test
    void generate_totalTokensEqualsSumOfInputAndOutput() {
        LlmAdapterResponse response = buildAdapter().generate(
                "What is 2 + 2? Answer in one word.",
                null
        );

        assertThat(response.getTotalTokens())
                .isEqualTo(response.getInputTokens() + response.getOutputTokens());
    }

    @Test
    void generate_reportsGroqProviderAndModel() {
        LlmAdapterResponse response = buildAdapter().generate(
                "What is 2 + 2? Answer in one word.",
                null
        );

        assertThat(response.getProvider()).isEqualTo(GroqAdapter.PROVIDER_ID);
        assertThat(response.getModel()).isNotNull().isNotBlank();
    }
}

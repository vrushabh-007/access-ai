package com.unacores.aigateway.provider.impl;

import com.unacores.aigateway.provider.LlmAdapterResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit test for MockAdapter.generate().
 * Phase 1 acceptance criterion: non-null text and positive token counts.
 * No Spring context is loaded — MockAdapter has no external dependencies.
 */
class MockAdapterTest {

    private MockAdapter adapter;

    @BeforeEach
    void setUp() {
        adapter = new MockAdapter();
    }

    @Test
    void generate_returnsNonNullText() {
        LlmAdapterResponse response = adapter.generate("What is my monthly spend?", "You are a financial assistant.");

        assertThat(response.getText()).isNotNull().isNotBlank();
    }

    @Test
    void generate_returnsPositiveInputTokenCount() {
        LlmAdapterResponse response = adapter.generate("What is my monthly spend?", "You are a financial assistant.");

        assertThat(response.getInputTokens()).isGreaterThan(0);
    }

    @Test
    void generate_returnsPositiveOutputTokenCount() {
        LlmAdapterResponse response = adapter.generate("What is my monthly spend?", "You are a financial assistant.");

        assertThat(response.getOutputTokens()).isGreaterThan(0);
    }

    @Test
    void generate_totalTokensEqualsSumOfInputAndOutput() {
        LlmAdapterResponse response = adapter.generate("What is my monthly spend?", "You are a financial assistant.");

        assertThat(response.getTotalTokens())
                .isEqualTo(response.getInputTokens() + response.getOutputTokens());
    }

    @Test
    void generate_reportsMockProviderAndModel() {
        LlmAdapterResponse response = adapter.generate("How is my spending trending?", null);

        assertThat(response.getProvider()).isEqualTo(MockAdapter.MOCK_PROVIDER_ID);
        assertThat(response.getModel()).isEqualTo(MockAdapter.MOCK_MODEL);
    }

    @Test
    void isConfigured_alwaysTrue() {
        // MockAdapter needs no credentials — always configured by design.
        assertThat(adapter.isConfigured()).isTrue();
    }

    @Test
    void generate_withNullSystemInstruction_stillReturnsPositiveTokens() {
        // System instruction is optional; null must not crash or produce zero tokens.
        LlmAdapterResponse response = adapter.generate("Show me my top expense category.", null);

        assertThat(response.getText()).isNotNull().isNotBlank();
        assertThat(response.getInputTokens()).isGreaterThan(0);
        assertThat(response.getOutputTokens()).isGreaterThan(0);
    }
}

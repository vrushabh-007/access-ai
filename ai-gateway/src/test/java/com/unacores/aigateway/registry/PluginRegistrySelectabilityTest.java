package com.unacores.aigateway.registry;

import com.unacores.aigateway.config.ProviderProperties;
import com.unacores.aigateway.provider.LlmProviderAdapter;
import com.unacores.aigateway.provider.impl.GroqAdapter;
import com.unacores.aigateway.provider.impl.MockAdapter;
import com.unacores.aigateway.repository.AiPluginInstanceRepository;
import com.unacores.aigateway.repository.AiProviderConfigRepository;
import com.unacores.aigateway.security.SecretsManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

/**
 * Tests the PluginRegistry's enforcement that an unconfigured adapter
 * cannot be selected as the active plugin.
 *
 * This is the automated half of Phase 2's "excluded from being selectable"
 * criterion. Repositories are mocked; no DB or Spring context is loaded.
 */
@ExtendWith(MockitoExtension.class)
class PluginRegistrySelectabilityTest {

    @Mock
    private AiProviderConfigRepository configRepository;

    @Mock
    private AiPluginInstanceRepository pluginInstanceRepository;

    @Mock
    private SecretsManager secretsManager;

    private PluginRegistry registry;

    @BeforeEach
    void setUp() {
        // Generic plugin instances table starts empty for these tests
        when(pluginInstanceRepository.findByEnabledTrue()).thenReturn(List.of());

        MockAdapter mockAdapter = new MockAdapter();

        // Build a GroqAdapter with NO api key → isConfigured() == false
        ProviderProperties props = new ProviderProperties();
        props.getGroq().setApiKey(null);
        GroqAdapter unconfiguredGroq = new GroqAdapter(props, null);

        registry = new PluginRegistry(
                List.of(mockAdapter, unconfiguredGroq),
                configRepository,
                pluginInstanceRepository,
                secretsManager,
                null
        );
    }

    @Test
    void setActivePlugin_throwsIllegalArgument_whenTargetAdapterIsNotConfigured() {
        // configRepository is NOT stubbed here — setActivePlugin() validates isConfigured()
        // before touching the repository, so it throws before any DB call is made.
        assertThatThrownBy(() ->
                registry.setActivePlugin("groq", "llama-3.1-8b-instant", null,
                        BigDecimal.ZERO, BigDecimal.ZERO))
                .isInstanceOf(com.unacores.aigateway.exception.BadPluginIdException.class)
                .hasMessageContaining("Cannot activate unconfigured plugin: groq");
    }

    @Test
    void setActivePlugin_allowsMockAdapter_becauseItIsAlwaysConfigured() {
        // Mock the save path — return a minimal config object
        when(configRepository.findByIsActiveTrue()).thenReturn(Optional.empty());
        when(configRepository.save(org.mockito.ArgumentMatchers.any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Should NOT throw — MockAdapter.isConfigured() always returns true
        var saved = registry.setActivePlugin("mock", "mock-model-v1", null,
                BigDecimal.ZERO, BigDecimal.ZERO);

        assertThat(saved.getPluginId()).isEqualTo("mock");
    }

    @Test
    void listAll_marksUnconfiguredAdapterWithConfiguredFalse() {
        var manifests = registry.listAll();

        // Find the Groq manifest
        var groqManifest = manifests.stream()
                .filter(m -> m.getId().equals("groq"))
                .findFirst()
                .orElseThrow(() -> new AssertionError("groq not in manifest list"));

        assertThat(groqManifest.isConfigured())
                .as("Groq adapter should report configured=false when no API key is set")
                .isFalse();
    }

    @Test
    void listAll_marksMockAdapterWithConfiguredTrue() {
        var manifests = registry.listAll();

        var mockManifest = manifests.stream()
                .filter(m -> m.getId().equals("mock"))
                .findFirst()
                .orElseThrow(() -> new AssertionError("mock not in manifest list"));

        assertThat(mockManifest.isConfigured()).isTrue();
    }

    @Test
    void getActiveAdapter_throwsClearError_whenConfiguredPluginBecomesUnconfigured() {
        // Simulate a DB row pointing at "groq" but the groq adapter has no key.
        // This must fail loudly, not silently substitute mock - see PluginRegistry's
        // getActiveAdapter() javadoc for why. Falling back on a real failure is
        // AnalyzeService's job, not something the registry should
        // paper over on its own.
        com.unacores.aigateway.entity.AiProviderConfig groqConfig =
                com.unacores.aigateway.entity.AiProviderConfig.builder()
                        .pluginId("groq")
                        .model("llama-3.1-8b-instant")
                        .isActive(true)
                        .inputPricePer1k(BigDecimal.ZERO)
                        .outputPricePer1k(BigDecimal.ZERO)
                        .build();
        when(configRepository.findByIsActiveTrue()).thenReturn(Optional.of(groqConfig));

        assertThatThrownBy(() -> registry.getActiveAdapter())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("groq");
    }

    @Test
    void getActiveAdapter_defaultsToMock_whenNoConfigRowExistsYet() {
        // Distinct from the case above: no config row at all (fresh install) is a
        // legitimate reason to default to mock - this is bootstrap behavior, not a
        // failure being papered over.
        when(configRepository.findByIsActiveTrue()).thenReturn(Optional.empty());

        LlmProviderAdapter active = registry.getActiveAdapter();
        assertThat(active.getProviderId()).isEqualTo(MockAdapter.MOCK_PROVIDER_ID);
    }
}

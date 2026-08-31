package com.unacores.aigateway.provider.impl;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class GenericHttpAdapterTest {

    @Test
    void buildCustomRequestBody_replacesTemplatePlaceholdersInsideJsonObject() throws Exception {
        String template = "{\"messages\":[{\"role\":\"user\",\"content\":\"{prompt}\"}],\"metadata\":{\"system\":\"{systemInstruction}\"}}";

        JsonNode body = GenericHttpAdapter.buildCustomRequestBody(template, "Hello from test", "Be concise");

        assertThat(body.get("messages").get(0).get("content").asText()).isEqualTo("Hello from test");
        assertThat(body.get("metadata").get("system").asText()).isEqualTo("Be concise");
    }
}

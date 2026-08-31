package com.unacores.aigateway.dto;

import com.unacores.aigateway.provider.RequestFormat;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreatePluginInstanceRequest {

    @NotBlank(message = "instanceKey is required")
    private String instanceKey;

    @NotBlank(message = "displayName is required")
    private String displayName;

    @NotNull(message = "requestFormat is required")
    private RequestFormat requestFormat;

    @NotBlank(message = "baseUrl is required")
    private String baseUrl;

    @NotBlank(message = "model is required")
    private String model;

    private String authHeaderName;
    private String authHeaderValueTemplate;
    private String extraHeadersJson;
    private String requestTemplateJson;
    private String responseTextPath;
    private String responseInputTokensPath;
    private String responseOutputTokensPath;
    private Integer timeoutSeconds;
    private java.math.BigDecimal inputPricePer1k;
    private java.math.BigDecimal outputPricePer1k;
    private String createdBy;

    /**
     * The API key to store in the secrets manager. This field is NEVER persisted
     * to the database — it is written to the secrets store and discarded here.
     */
    private String apiKey;
}

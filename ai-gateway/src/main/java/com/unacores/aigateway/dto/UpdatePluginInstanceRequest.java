package com.unacores.aigateway.dto;

import com.unacores.aigateway.provider.RequestFormat;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePluginInstanceRequest {
    private String displayName;
    private RequestFormat requestFormat;
    private String baseUrl;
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
    private Boolean enabled;

    /**
     * Updated API key to store in the secrets manager. Null means "leave unchanged".
     * Never persisted to DB.
     */
    private String apiKey;
}

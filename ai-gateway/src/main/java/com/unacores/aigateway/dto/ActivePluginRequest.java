package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivePluginRequest {
    private String pluginId;
    private String model;
    private String fallbackPluginId;
    private BigDecimal inputPricePer1k;
    private BigDecimal outputPricePer1k;
}

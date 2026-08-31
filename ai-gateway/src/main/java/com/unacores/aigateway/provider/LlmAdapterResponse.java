package com.unacores.aigateway.provider;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LlmAdapterResponse {
    private String text;
    private String provider;
    private String model;
    private long inputTokens;
    private long outputTokens;
    private long totalTokens;
}

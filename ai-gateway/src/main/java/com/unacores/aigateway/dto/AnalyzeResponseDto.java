package com.unacores.aigateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyzeResponseDto {

    private UUID sessionId;
    private Object output;
    private boolean parsed;
    private String provider;
    private String model;
    private long inputTokens;
    private long outputTokens;
    private long totalTokens;
}

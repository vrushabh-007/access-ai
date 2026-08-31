package com.unacores.aigateway.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request body for the dedicated per-template endpoints (e.g. POST /v1/analyze/loan-eligibility).
 * No promptId here - the endpoint itself determines which template is used, so the caller
 * only ever needs to send their data.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyzeDataOnlyRequestDto {

    @NotNull(message = "data is required")
    private Object data;
}

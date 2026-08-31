package com.unacores.aigateway.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyzeRequestDto {

    @NotNull(message = "promptId is required")
    private Integer promptId;

    @NotNull(message = "data is required")
    private Object data;
}

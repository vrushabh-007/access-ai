package com.unacores.aigateway.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Computes per-call AI costs from a pricing snapshot.
 *
 * <p>The snapshot ({@code inputPricePer1k}, {@code outputPricePer1k}) must be read from
 * {@code AiProviderConfig} exactly once at the START of the chat call and passed in here.
 * Never re-query the config after the call starts — if pricing changes mid-call, this
 * call's log row should reflect the price that was in effect when it began, which is what
 * makes historical billing figures correct and auditable.
 *
 * <p>Cost formula: {@code tokens / 1000 * pricePerThousand}, rounded to 6 decimal places
 * (HALF_UP) to match the {@code ai_usage_log} column scale.
 */
public class CostCalculator {

    private static final BigDecimal THOUSAND = new BigDecimal("1000");

    private CostCalculator() {
        // Static utility — not instantiable
    }

    /**
     * @param inputTokens     number of input/prompt tokens consumed
     * @param inputPricePer1k price per 1,000 input tokens from the config snapshot
     * @return computed input cost; {@code BigDecimal.ZERO} if price is null/zero
     */
    public static BigDecimal computeInputCost(long inputTokens, BigDecimal inputPricePer1k) {
        if (inputPricePer1k == null || inputPricePer1k.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(inputTokens)
                .multiply(inputPricePer1k)
                .divide(THOUSAND, 6, RoundingMode.HALF_UP);
    }

    /**
     * @param outputTokens     number of output/completion tokens generated
     * @param outputPricePer1k price per 1,000 output tokens from the config snapshot
     * @return computed output cost; {@code BigDecimal.ZERO} if price is null/zero
     */
    public static BigDecimal computeOutputCost(long outputTokens, BigDecimal outputPricePer1k) {
        if (outputPricePer1k == null || outputPricePer1k.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(outputTokens)
                .multiply(outputPricePer1k)
                .divide(THOUSAND, 6, RoundingMode.HALF_UP);
    }
}

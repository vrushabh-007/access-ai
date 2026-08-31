package com.unacores.aigateway.provider;

public class TokenEstimator {

    private static final int CHARS_PER_TOKEN = 4;

    public static long estimateTokens(String text) {
        if (text == null || text.isBlank()) {
            return 0;
        }
        return Math.max(1, (long) Math.ceil((double) text.length() / CHARS_PER_TOKEN));
    }
}

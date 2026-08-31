package com.unacores.aigateway.exception;

/**
 * Thrown by {@code AnalyzeService} when both the primary provider and its
 * configured fallback (if any) have failed to produce a response.
 *
 * <p>The {@code GlobalExceptionHandler} maps this to HTTP 502 Bad Gateway — the upstream
 * provider(s) are the source of failure, not the gateway itself.
 */
public class AllProvidersFailedException extends RuntimeException {

    public AllProvidersFailedException(String message) {
        super(message);
    }

    public AllProvidersFailedException(String message, Throwable cause) {
        super(message, cause);
    }
}

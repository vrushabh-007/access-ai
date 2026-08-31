package com.unacores.aigateway.exception;

/**
 * Thrown when a {@code promptId} references a prompt template that does not exist
 * or is disabled.
 */
public class PromptTemplateNotFoundException extends RuntimeException {

    public PromptTemplateNotFoundException(String message) {
        super(message);
    }
}

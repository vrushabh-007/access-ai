package com.unacores.aigateway.exception;

public class InvalidPluginStateException extends RuntimeException {
    public InvalidPluginStateException(String message) {
        super(message);
    }

    public InvalidPluginStateException(String message, Throwable cause) {
        super(message, cause);
    }
}

package com.unacores.aigateway.exception;

public class BadPluginIdException extends RuntimeException {
    public BadPluginIdException(String message) {
        super(message);
    }

    public BadPluginIdException(String message, Throwable cause) {
        super(message, cause);
    }
}

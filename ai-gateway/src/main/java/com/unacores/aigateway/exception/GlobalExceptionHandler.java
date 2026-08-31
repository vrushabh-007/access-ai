package com.unacores.aigateway.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Central exception → HTTP status mapping for all ai-gateway controllers.
 *
 * <p>
 * Known mappings:
 * <ul>
 * <li>{@link AllProvidersFailedException} → 502</li>
 * <li>{@link BadPluginIdException} → 400</li>
 * <li>{@link InvalidPluginStateException} → 409</li>
 * <li>Uncaught exceptions → 500 with no internal stack traces leaked to the
 * caller</li>
 * </ul>
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(AllProvidersFailedException.class)
    public ResponseEntity<Map<String, Object>> handleAllProvidersFailed(AllProvidersFailedException ex) {
        log.error("All providers failed: {}", ex.getMessage());
        return buildError(HttpStatus.BAD_GATEWAY, "All providers failed", ex.getMessage());
    }

    @ExceptionHandler(PromptTemplateNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handlePromptTemplateNotFound(PromptTemplateNotFoundException ex) {
        log.warn("Prompt template not found: {}", ex.getMessage());
        return buildError(HttpStatus.BAD_REQUEST, "Invalid prompt template", ex.getMessage());
    }

    @ExceptionHandler(BadPluginIdException.class)
    public ResponseEntity<Map<String, Object>> handleBadPluginId(BadPluginIdException ex) {
        log.warn("Bad plugin id: {}", ex.getMessage());
        return buildError(HttpStatus.BAD_REQUEST, "Bad plugin id", ex.getMessage());
    }

    @ExceptionHandler(InvalidPluginStateException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidPluginState(InvalidPluginStateException ex) {
        log.warn("Invalid plugin state: {}", ex.getMessage());
        return buildError(HttpStatus.CONFLICT, "Invalid state", ex.getMessage());
    }

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleMethodArgumentNotValid(org.springframework.web.bind.MethodArgumentNotValidException ex) {
        String details = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b)
                .orElse("Validation failed");
        log.warn("Validation failed: {}", details);
        return buildError(HttpStatus.BAD_REQUEST, "Validation Failed", details);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException ex) {
        log.warn("Bad request: {}", ex.getMessage());
        return buildError(HttpStatus.BAD_REQUEST, "Bad Request", ex.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(IllegalStateException ex) {
        log.warn("Illegal state: {}", ex.getMessage());
        return buildError(HttpStatus.CONFLICT, "Invalid State", ex.getMessage());
    }

    @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleHttpMessageNotReadable(org.springframework.http.converter.HttpMessageNotReadableException ex) {
        String causeMessage = (ex.getMostSpecificCause() != null) ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        log.warn("Malformed JSON request body: {}", causeMessage);
        return buildError(HttpStatus.BAD_REQUEST, "Malformed JSON", "Invalid JSON or parameter value: " + causeMessage);
    }

    @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, Object>> handleMethodNotSupported(
            org.springframework.web.HttpRequestMethodNotSupportedException ex) {
        log.warn("Method not supported: {}", ex.getMessage());
        return buildError(HttpStatus.METHOD_NOT_ALLOWED, "Method Not Allowed", ex.getMessage());
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNoResourceFound(
            org.springframework.web.servlet.resource.NoResourceFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return buildError(HttpStatus.NOT_FOUND, "Not Found", ex.getMessage());
    }

    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrityViolation(
            org.springframework.dao.DataIntegrityViolationException ex) {
        String msg = (ex.getMostSpecificCause() != null) ? ex.getMostSpecificCause().getMessage() : ex.getMessage();
        log.warn("Data integrity violation: {}", msg);
        return buildError(HttpStatus.CONFLICT, "Data Conflict", "Data constraint violation: " + msg);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
        log.error("Unexpected error in ai-gateway", ex);
        String message = (ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : "An unexpected error occurred.";
        return buildError(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error", message);
    }

    private ResponseEntity<Map<String, Object>> buildError(HttpStatus status, String error, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", error);
        body.put("message", message);
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(status).body(body);
    }
}

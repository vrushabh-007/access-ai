package com.unacores.aigateway.controller;

import com.unacores.aigateway.dto.HealthResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
public class HealthController {

    @GetMapping("/health")
    public ResponseEntity<HealthResponse> healthCheck() {
        HealthResponse response = HealthResponse.builder()
                .status("UP")
                .service("ai-gateway")
                .timestamp(Instant.now())
                .build();
        return ResponseEntity.ok(response);
    }
}

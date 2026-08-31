package com.unacores.aigateway.repository;

import com.unacores.aigateway.entity.AiProviderConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AiProviderConfigRepository extends JpaRepository<AiProviderConfig, UUID> {
    Optional<AiProviderConfig> findByIsActiveTrue();
    Optional<AiProviderConfig> findByPluginId(String pluginId);
}

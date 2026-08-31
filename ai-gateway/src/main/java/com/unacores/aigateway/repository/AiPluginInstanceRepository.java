package com.unacores.aigateway.repository;

import com.unacores.aigateway.entity.AiPluginInstance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AiPluginInstanceRepository extends JpaRepository<AiPluginInstance, UUID> {
    List<AiPluginInstance> findByEnabledTrue();
    Optional<AiPluginInstance> findByInstanceKey(String instanceKey);
    boolean existsByInstanceKey(String instanceKey);
}

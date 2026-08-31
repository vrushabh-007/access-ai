package com.unacores.aigateway.repository;

import com.unacores.aigateway.entity.AiUsageLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AiUsageLogRepository extends JpaRepository<AiUsageLog, UUID> {

    List<AiUsageLog> findAllByOrderByCreatedAtDesc();

    List<AiUsageLog> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);

    long countByStatus(String status);
}

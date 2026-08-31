package com.unacores.aigateway.repository;

import com.unacores.aigateway.entity.TenantSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TenantSessionRepository extends JpaRepository<TenantSession, UUID> {

    List<TenantSession> findAllByOrderByCreatedAtDesc();

    List<TenantSession> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
}

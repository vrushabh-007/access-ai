package com.unacores.aigateway.repository;

import com.unacores.aigateway.entity.PromptTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PromptTemplateRepository extends JpaRepository<PromptTemplate, Integer> {

    Optional<PromptTemplate> findByCode(String code);
}

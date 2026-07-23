package com.assessment.repository;

import com.assessment.entity.Syllabus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SyllabusRepository extends JpaRepository<Syllabus, UUID> {
    List<Syllabus> findByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<Syllabus> findByIdAndUserId(UUID id, UUID userId);
}

package com.assessment.repository;

import com.assessment.entity.CheatingReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CheatingReportRepository extends JpaRepository<CheatingReport, UUID> {
    Optional<CheatingReport> findByTestId(UUID testId);
    boolean existsByTestId(UUID testId);
}

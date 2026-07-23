package com.assessment.repository;

import com.assessment.entity.Test;
import com.assessment.enums.TestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TestRepository extends JpaRepository<Test, UUID> {

    List<Test> findByUserIdOrderByStartedAtDesc(UUID userId);

    List<Test> findByUserIdAndStatus(UUID userId, TestStatus status);

    Optional<Test> findByIdAndUserId(UUID testId, UUID userId);

    List<Test> findByUserIdAndStatusOrderByStartedAtAsc(UUID userId, TestStatus status);

    // Activity heatmap — tests per day for last 365 days
    @Query(value = """
        SELECT DATE(t.started_at) as date, COUNT(t.id) as count
        FROM tests t
        WHERE t.user_id = :userId
        AND t.started_at >= NOW() - INTERVAL '365 days'
        GROUP BY DATE(t.started_at)
        ORDER BY date ASC
        """, nativeQuery = true)
    List<Object[]> findActivityByUserId(@Param("userId") UUID userId);
}

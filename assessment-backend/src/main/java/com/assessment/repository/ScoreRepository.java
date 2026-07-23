package com.assessment.repository;

import com.assessment.entity.Score;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ScoreRepository extends JpaRepository<Score, UUID> {

    List<Score> findByTestId(UUID testId);

    List<Score> findByUserId(UUID userId);

    @Query("""
        SELECT s FROM Score s
        JOIN s.question q
        JOIN q.topic t
        WHERE s.user.id = :userId AND t.id = :topicId
        """)
    List<Score> findByUserIdAndTopicId(@Param("userId") UUID userId,
                                       @Param("topicId") UUID topicId);

    @Query("""
        SELECT COUNT(s) FROM Score s
        WHERE s.test.id = :testId AND s.isCorrect = true
        """)
    long countCorrectByTestId(@Param("testId") UUID testId);

    @Query("""
        SELECT s FROM Score s
        JOIN FETCH s.question q
        JOIN FETCH q.topic t
        WHERE s.test.id = :testId
        """)
    List<Score> findByTestIdWithDetails(@Param("testId") UUID testId);
}

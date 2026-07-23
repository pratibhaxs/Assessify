package com.assessment.repository;

import com.assessment.entity.TopicConfidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TopicConfidenceRepository extends JpaRepository<TopicConfidence, UUID> {

    List<TopicConfidence> findByUserIdOrderByScorePctAsc(UUID userId);

    Optional<TopicConfidence> findByUserIdAndTopicId(UUID userId, UUID topicId);

    // All confidences for a user in a given subject
    @Query("""
        SELECT tc FROM TopicConfidence tc
        JOIN tc.topic t
        WHERE tc.user.id = :userId
          AND t.subject.id = :subjectId
        ORDER BY t.orderIndex ASC
        """)
    List<TopicConfidence> findByUserIdAndSubjectId(
            @Param("userId") UUID userId,
            @Param("subjectId") UUID subjectId);

    // Weak topics (score < 50) for a user
    @Query("""
        SELECT tc FROM TopicConfidence tc
        WHERE tc.user.id = :userId
          AND tc.scorePct < 50
          AND tc.totalAttempts > 0
        ORDER BY tc.scorePct ASC
        """)
    List<TopicConfidence> findWeakTopicsByUserId(@Param("userId") UUID userId);

    // Topics not tested in the last N days
    @Query(value = """
        SELECT tc.* FROM topic_confidence tc
        WHERE tc.user_id = :userId
          AND tc.last_tested < NOW() - INTERVAL ':days days'
        """, nativeQuery = true)
    List<TopicConfidence> findForgottenTopics(
            @Param("userId") UUID userId,
            @Param("days") int days);

    // Topic IDs already tracked for this user
    @Query("SELECT tc.topic.id FROM TopicConfidence tc WHERE tc.user.id = :userId")
    List<UUID> findTrackedTopicIdsByUserId(@Param("userId") UUID userId);
}

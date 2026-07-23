package com.assessment.repository;

import com.assessment.entity.Question;
import com.assessment.enums.Difficulty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface QuestionRepository extends JpaRepository<Question, UUID> {

    List<Question> findByTopicIdAndDifficulty(UUID topicId, Difficulty difficulty);

    List<Question> findByTopicId(UUID topicId);

    @Query(value = """
        SELECT q.* FROM questions q
        WHERE q.topic_id IN :topicIds
        AND q.difficulty = :difficulty
        ORDER BY RANDOM()
        LIMIT :limit
        """, nativeQuery = true)
    List<Question> findRandomByTopicIdsAndDifficulty(
        @Param("topicIds") List<UUID> topicIds,
        @Param("difficulty") String difficulty,
        @Param("limit") int limit
    );

    @Query(value = """
        SELECT q.* FROM questions q
        WHERE q.topic_id IN :topicIds
        ORDER BY RANDOM()
        LIMIT :limit
        """, nativeQuery = true)
    List<Question> findRandomByTopicIds(
        @Param("topicIds") List<UUID> topicIds,
        @Param("limit") int limit
    );

    long countByTopicId(UUID topicId);
}

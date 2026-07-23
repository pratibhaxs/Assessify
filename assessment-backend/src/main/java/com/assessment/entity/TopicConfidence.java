package com.assessment.entity;

import com.assessment.enums.ConfidenceTrend;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
    name = "topic_confidence",
    uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "topic_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TopicConfidence {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "topic_id", nullable = false)
    private Topic topic;

    @Column(name = "total_attempts", nullable = false)
    @Builder.Default
    private int totalAttempts = 0;

    @Column(name = "correct_count", nullable = false)
    @Builder.Default
    private int correctCount = 0;

    // Computed: (correctCount / totalAttempts) * 100
    @Column(name = "score_pct", nullable = false)
    @Builder.Default
    private double scorePct = 0.0;

    // Previous score before last update — used to compute trend
    @Column(name = "previous_score_pct")
    private Double previousScorePct;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ConfidenceTrend trend = ConfidenceTrend.NEW;

    @UpdateTimestamp
    @Column(name = "last_tested")
    private LocalDateTime lastTested;
}

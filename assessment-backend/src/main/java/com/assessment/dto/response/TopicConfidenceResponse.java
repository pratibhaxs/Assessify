package com.assessment.dto.response;

import com.assessment.enums.ConfidenceTrend;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class TopicConfidenceResponse {

    private UUID topicId;
    private String topicName;
    private UUID subjectId;
    private String subjectName;

    private double scorePct;
    private int totalAttempts;
    private int correctCount;
    private ConfidenceTrend trend;
    private LocalDateTime lastTested;

    // Derived label for frontend display
    private String level;   // "new" | "weak" | "medium" | "strong"
    private String trendIcon; // "↑" | "↓" | "→" | "✦"

    // All topic confidences for a subject, used in the selector
    @Data
    @Builder
    public static class SubjectConfidenceMap {
        private UUID subjectId;
        private List<TopicConfidenceResponse> topics;
        private double avgConfidence;
        private int weakCount;
        private int strongCount;
        private int newCount;
    }
}

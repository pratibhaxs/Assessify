package com.assessment.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class AnalyticsResponse {

    // Overall stats
    private int totalTestsTaken;
    private int totalQuestionsAttempted;
    private double overallAccuracy;
    private double bestScore;
    private double averageScore;

    // Score trend over time (for line chart)
    private List<ScoreTrend> scoreTrend;

    // Topic-wise accuracy (for bar chart)
    private Map<String, Double> topicAccuracy;

    // Difficulty breakdown (for pie chart)
    private Map<String, Integer> difficultyBreakdown;

    // Weak topics (accuracy < 50%)
    private List<WeakTopic> weakTopics;

    // Strong topics (accuracy >= 80%)
    private List<String> strongTopics;

    @Data
    @Builder
    public static class ScoreTrend {
        private LocalDateTime date;
        private double score;
        private String difficulty;
    }

    @Data
    @Builder
    public static class WeakTopic {
        private String topicName;
        private String subjectName;
        private double accuracy;
        private int attempts;
    }
}

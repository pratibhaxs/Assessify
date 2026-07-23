package com.assessment.dto.response;

import com.assessment.enums.QuestionType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class ResultResponse {

    private UUID testId;
    private int totalQuestions;
    private int correctAnswers;
    private int wrongAnswers;
    private int skippedAnswers;
    private double scorePercentage;
    private LocalDateTime submittedAt;

    private Map<String, Double> topicWiseAccuracy;
    private String recommendedNextDifficulty;
    private String adaptiveMessage;

    private List<QuestionResult> questionResults;

    @Data
    @Builder
    public static class QuestionResult {
        private UUID questionId;
        private QuestionType questionType;
        private String body;
        private String optionA;
        private String optionB;
        private String optionC;
        private String optionD;
        private String correctOption;
        private String selectedOption;
        private String writtenAnswer;
        private boolean isCorrect;
        private String explanation;
        private String topicName;
        private String subjectName;
        private boolean isBookmarked;
    }
}

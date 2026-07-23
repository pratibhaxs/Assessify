package com.assessment.dto.response;

import com.assessment.enums.Difficulty;
import com.assessment.enums.QuestionType;
import com.assessment.enums.TestStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class TestResponse {

    private UUID testId;
    private Difficulty difficulty;
    private TestStatus status;
    private Integer timeLimitSec;
    private LocalDateTime startedAt;
    private Double scorePercentage;
    private List<QuestionResponse> questions;

    // Phase 2: adaptive difficulty recommendation
    private Difficulty recommendedNextDifficulty;
    private String adaptiveMessage;

    @Data
    @Builder
    public static class QuestionResponse {
        private UUID questionId;
        private String body;
        private QuestionType questionType;
        private String optionA;
        private String optionB;
        private String optionC;
        private String optionD;
        private Difficulty difficulty;
        private String topicName;
        // Phase 2: CODING fields
        private String codeTemplate;
        private String expectedOutput;
    }
}

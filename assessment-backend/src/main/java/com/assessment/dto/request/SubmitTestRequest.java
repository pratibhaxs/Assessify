package com.assessment.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class SubmitTestRequest {

    @NotEmpty(message = "Answers list cannot be empty")
    private List<AnswerEntry> answers;

    @Data
    public static class AnswerEntry {
        private UUID questionId;

        // For MCQ: A/B/C/D
        private String selectedOption;

        // Phase 2: For DESCRIPTIVE and CODING questions
        private String writtenAnswer;

        private Integer timeTakenSec;
    }
}

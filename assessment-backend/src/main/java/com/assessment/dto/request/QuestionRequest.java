package com.assessment.dto.request;

import com.assessment.enums.Difficulty;
import com.assessment.enums.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class QuestionRequest {

    @NotBlank(message = "Question body is required")
    private String body;

    @NotNull(message = "Topic is required")
    private UUID topicId;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    // Phase 2: question type
    private QuestionType questionType = QuestionType.MCQ;

    // MCQ fields (required only when questionType = MCQ)
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;

    // For MCQ: A/B/C/D. For DESCRIPTIVE/CODING: model answer
    private String correctOption;

    private String explanation;

    // Phase 2: CODING question fields
    private String codeTemplate;
    private String expectedOutput;
}

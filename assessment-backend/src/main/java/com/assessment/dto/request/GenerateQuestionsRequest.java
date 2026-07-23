package com.assessment.dto.request;

import com.assessment.enums.Difficulty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class GenerateQuestionsRequest {

    @NotEmpty(message = "At least one topic must be selected")
    private List<UUID> topicIds;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    @Min(value = 3, message = "Minimum 3 questions")
    @Max(value = 20, message = "Maximum 20 questions")
    private int count = 10;
}

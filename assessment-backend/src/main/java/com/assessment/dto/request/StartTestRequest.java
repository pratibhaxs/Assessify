package com.assessment.dto.request;

import com.assessment.enums.Difficulty;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class StartTestRequest {

    @NotEmpty(message = "At least one topic must be selected")
    private List<UUID> topicIds;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    private Integer questionCount = 10;   // default 10 questions
    private Integer timeLimitSec = 1800;  // default 30 minutes
}

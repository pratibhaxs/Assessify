package com.assessment.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class TopicRequest {

    @NotBlank(message = "Topic name is required")
    private String name;

    private String description;

    @NotNull(message = "Subject ID is required")
    private UUID subjectId;

    private Integer orderIndex = 0;
}

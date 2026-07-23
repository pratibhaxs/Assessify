package com.assessment.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class BookmarkRequest {

    @NotNull(message = "Question ID is required")
    private UUID questionId;

    private String note;
}

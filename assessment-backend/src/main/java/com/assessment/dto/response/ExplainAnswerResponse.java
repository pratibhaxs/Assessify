package com.assessment.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ExplainAnswerResponse {
    private List<String> steps;
    private String summary;
    private String whyWrong;       // null if user answered correctly
    private String correctOption;
    private boolean userWasCorrect;
}

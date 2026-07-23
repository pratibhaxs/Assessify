package com.assessment.dto.request;

import lombok.Data;

@Data
public class ExplainAnswerRequest {
    private String questionBody;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String correctOption;
    private String selectedOption;  // user's answer (may be wrong)
    private String existingExplanation; // if already has one, enrich it
}

package com.assessment.dto.request;
import lombok.Data;
@Data
public class CodeExecutionRequest {
    private String language;
    private String code;
    private String stdin;
}

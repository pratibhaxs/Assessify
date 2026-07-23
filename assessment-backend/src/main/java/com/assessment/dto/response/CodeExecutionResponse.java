package com.assessment.dto.response;
import lombok.Builder;
import lombok.Data;
@Data @Builder
public class CodeExecutionResponse {
    private String stdout;
    private String stderr;
    private int    exitCode;
    private String language;
    private boolean success;
    private String error;
}

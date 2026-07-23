package com.assessment.controller;

import com.assessment.dto.request.CodeExecutionRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.CodeExecutionResponse;
import com.assessment.service.CodeExecutionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/code") @RequiredArgsConstructor
public class CodeExecutionController {
    private final CodeExecutionService codeExecutionService;

    @PostMapping("/execute")
    public ResponseEntity<ApiResponse<CodeExecutionResponse>> execute(
            @RequestBody CodeExecutionRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Code executed",
                codeExecutionService.execute(request)));
    }
}

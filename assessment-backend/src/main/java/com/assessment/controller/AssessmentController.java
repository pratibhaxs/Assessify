package com.assessment.controller;

import com.assessment.dto.request.StartTestRequest;
import com.assessment.dto.request.SubmitTestRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.ResultResponse;
import com.assessment.dto.response.TestResponse;
import com.assessment.service.AssessmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tests")
@RequiredArgsConstructor
public class AssessmentController {

    private final AssessmentService assessmentService;

    @PostMapping("/start")
    public ResponseEntity<ApiResponse<TestResponse>> startTest(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody StartTestRequest request) {
        TestResponse response = assessmentService.startTest(userDetails.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Test started", response));
    }

    @PostMapping("/{testId}/submit")
    public ResponseEntity<ApiResponse<ResultResponse>> submitTest(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID testId,
            @Valid @RequestBody SubmitTestRequest request) {
        ResultResponse result = assessmentService.submitTest(
                userDetails.getUsername(), testId, request);
        return ResponseEntity.ok(ApiResponse.success("Test submitted", result));
    }

    @GetMapping("/{testId}/result")
    public ResponseEntity<ApiResponse<ResultResponse>> getResult(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID testId) {
        ResultResponse result = assessmentService.getResult(userDetails.getUsername(), testId);
        return ResponseEntity.ok(ApiResponse.success("Result fetched", result));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<TestResponse>>> getHistory(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<TestResponse> history = assessmentService.getHistory(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("History fetched", history));
    }
}

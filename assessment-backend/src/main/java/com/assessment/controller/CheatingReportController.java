package com.assessment.controller;

import com.assessment.dto.request.CheatingReportRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.CheatingReportResponse;
import com.assessment.service.CheatingReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.Optional;
import java.util.UUID;

@RestController @RequestMapping("/api/tests") @RequiredArgsConstructor
public class CheatingReportController {
    private final CheatingReportService cheatingReportService;

    @PostMapping("/{testId}/report")
    public ResponseEntity<ApiResponse<CheatingReportResponse>> submitReport(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID testId,
            @RequestBody CheatingReportRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Report saved",
                cheatingReportService.saveReport(userDetails.getUsername(), testId, request)));
    }

    @GetMapping("/{testId}/report")
    public ResponseEntity<ApiResponse<CheatingReportResponse>> getReport(
            @PathVariable UUID testId) {
        Optional<CheatingReportResponse> report = cheatingReportService.getReport(testId);
        return report.map(r -> ResponseEntity.ok(ApiResponse.success("Report fetched", r)))
                .orElse(ResponseEntity.ok(ApiResponse.success("No report", null)));
    }
}

package com.assessment.service;

import com.assessment.dto.request.CheatingReportRequest;
import com.assessment.dto.response.CheatingReportResponse;
import com.assessment.entity.CheatingReport;
import com.assessment.entity.Test;
import com.assessment.entity.User;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service @RequiredArgsConstructor @Slf4j
public class CheatingReportService {

    private final CheatingReportRepository reportRepository;
    private final TestRepository           testRepository;
    private final UserRepository           userRepository;
    private final ObjectMapper             objectMapper = new ObjectMapper();

    @Transactional
    public CheatingReportResponse saveReport(String userEmail, UUID testId, CheatingReportRequest req) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Test test = testRepository.findByIdAndUserId(testId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Test not found"));

        int total = req.getTabSwitches() + req.getFullscreenExits()
                  + req.getPasteAttempts() + req.getCopyAttempts();
        String risk = total >= 10 ? "HIGH" : total >= 4 ? "MEDIUM" : "LOW";

        String log = "[]";
        try { log = objectMapper.writeValueAsString(
                req.getViolations() != null ? req.getViolations() : List.of()); }
        catch (Exception ignored) {}

        CheatingReport report = CheatingReport.builder()
                .test(test).user(user)
                .tabSwitches(req.getTabSwitches()).fullscreenExits(req.getFullscreenExits())
                .pasteAttempts(req.getPasteAttempts()).copyAttempts(req.getCopyAttempts())
                .totalViolations(total).violationsLog(log).riskLevel(risk).build();

        reportRepository.findByTestId(testId).ifPresent(r -> report.setId(r.getId()));
        return mapToResponse(reportRepository.save(report));
    }

    public Optional<CheatingReportResponse> getReport(UUID testId) {
        return reportRepository.findByTestId(testId).map(this::mapToResponse);
    }

    private CheatingReportResponse mapToResponse(CheatingReport r) {
        String color   = switch (r.getRiskLevel()) { case "HIGH" -> "red"; case "MEDIUM" -> "yellow"; default -> "green"; };
        StringBuilder sb = new StringBuilder();
        if (r.getTabSwitches()    > 0) sb.append("Switched tabs ").append(r.getTabSwitches()).append(" time(s). ");
        if (r.getFullscreenExits()> 0) sb.append("Exited fullscreen ").append(r.getFullscreenExits()).append(" time(s). ");
        if (r.getPasteAttempts()  > 0) sb.append("Paste attempt ").append(r.getPasteAttempts()).append(" time(s). ");
        if (r.getCopyAttempts()   > 0) sb.append("Copy attempt ").append(r.getCopyAttempts()).append(" time(s). ");
        if (sb.isEmpty()) sb.append("No violations detected.");

        List<Map<String, String>> violations = List.of();
        try { if (r.getViolationsLog() != null)
            violations = objectMapper.readValue(r.getViolationsLog(), new TypeReference<>() {}); }
        catch (Exception ignored) {}

        return CheatingReportResponse.builder()
                .testId(r.getTest().getId()).tabSwitches(r.getTabSwitches())
                .fullscreenExits(r.getFullscreenExits()).pasteAttempts(r.getPasteAttempts())
                .copyAttempts(r.getCopyAttempts()).totalViolations(r.getTotalViolations())
                .riskLevel(r.getRiskLevel()).riskColor(color).summary(sb.toString().trim())
                .violations(violations).createdAt(r.getCreatedAt()).build();
    }
}

package com.assessment.controller;

import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.TopicConfidenceResponse;
import com.assessment.service.TopicConfidenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/confidence")
@RequiredArgsConstructor
public class TopicConfidenceController {

    private final TopicConfidenceService confidenceService;

    // GET /api/confidence/subject/{subjectId}
    // Returns all topics with confidence scores for the selector UI
    @GetMapping("/subject/{subjectId}")
    public ResponseEntity<ApiResponse<TopicConfidenceResponse.SubjectConfidenceMap>> getForSubject(
            @PathVariable UUID subjectId,
            @AuthenticationPrincipal UserDetails userDetails) {

        TopicConfidenceResponse.SubjectConfidenceMap data =
                confidenceService.getConfidenceForSubject(userDetails.getUsername(), subjectId);

        return ResponseEntity.ok(ApiResponse.success("Confidence fetched", data));
    }

    // GET /api/confidence/weak-topics
    // Returns IDs of topics with score < 50% (for quick "practice weak" button)
    @GetMapping("/weak-topics")
    public ResponseEntity<ApiResponse<List<UUID>>> getWeakTopicIds(
            @AuthenticationPrincipal UserDetails userDetails) {

        List<UUID> ids = confidenceService.getWeakTopicIds(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Weak topics fetched", ids));
    }
}

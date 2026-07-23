package com.assessment.controller;

import com.assessment.dto.request.QuestionRequest;
import com.assessment.dto.request.SubjectRequest;
import com.assessment.dto.request.TopicRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.entity.Question;
import com.assessment.entity.Subject;
import com.assessment.entity.Topic;
import com.assessment.service.QuestionService;
import com.assessment.service.SubjectService;
import com.assessment.service.TopicService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final SubjectService subjectService;
    private final TopicService topicService;
    private final QuestionService questionService;

    // ── Subjects ──────────────────────────────────────────────────────────────

    @PostMapping("/subjects")
    public ResponseEntity<ApiResponse<Subject>> createSubject(
            @Valid @RequestBody SubjectRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Subject created", subjectService.create(request)));
    }

    @PutMapping("/subjects/{id}")
    public ResponseEntity<ApiResponse<Subject>> updateSubject(
            @PathVariable UUID id, @Valid @RequestBody SubjectRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Subject updated", subjectService.update(id, request)));
    }

    @DeleteMapping("/subjects/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSubject(@PathVariable UUID id) {
        subjectService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Subject deleted", null));
    }

    // ── Topics ────────────────────────────────────────────────────────────────

    @PostMapping("/topics")
    public ResponseEntity<ApiResponse<Topic>> createTopic(
            @Valid @RequestBody TopicRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Topic created", topicService.create(request)));
    }

    @PutMapping("/topics/{id}")
    public ResponseEntity<ApiResponse<Topic>> updateTopic(
            @PathVariable UUID id, @Valid @RequestBody TopicRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Topic updated", topicService.update(id, request)));
    }

    @DeleteMapping("/topics/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTopic(@PathVariable UUID id) {
        topicService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Topic deleted", null));
    }

    // ── Questions ─────────────────────────────────────────────────────────────

    @GetMapping("/questions")
    public ResponseEntity<ApiResponse<List<Question>>> getQuestions(
            @RequestParam UUID topicId) {
        return ResponseEntity.ok(ApiResponse.success("Questions fetched",
                questionService.getByTopicId(topicId)));
    }

    @PostMapping("/questions")
    public ResponseEntity<ApiResponse<Question>> createQuestion(
            @Valid @RequestBody QuestionRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Question created", questionService.create(request)));
    }

    @PutMapping("/questions/{id}")
    public ResponseEntity<ApiResponse<Question>> updateQuestion(
            @PathVariable UUID id, @Valid @RequestBody QuestionRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Question updated", questionService.update(id, request)));
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteQuestion(@PathVariable UUID id) {
        questionService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Question deleted", null));
    }
}

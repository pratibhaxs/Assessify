package com.assessment.controller;

import com.assessment.dto.response.ApiResponse;
import com.assessment.entity.Subject;
import com.assessment.entity.Topic;
import com.assessment.service.SubjectService;
import com.assessment.service.TopicService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/subjects")
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectService subjectService;
    private final TopicService topicService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Subject>>> getAllSubjects() {
        return ResponseEntity.ok(ApiResponse.success("Subjects fetched", subjectService.getAllSubjects()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Subject>> getSubject(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success("Subject fetched", subjectService.getById(id)));
    }

    @GetMapping("/{id}/topics")
    public ResponseEntity<ApiResponse<List<Topic>>> getTopics(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success("Topics fetched", topicService.getBySubjectId(id)));
    }
}

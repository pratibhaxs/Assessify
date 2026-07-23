package com.assessment.controller;

import com.assessment.dto.request.SyllabusGenerateRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.SyllabusResponse;
import com.assessment.dto.response.TestResponse;
import com.assessment.service.SyllabusService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/syllabus")
@RequiredArgsConstructor
public class SyllabusController {

    private final SyllabusService syllabusService;

    // Upload PDF
    @PostMapping(value = "/upload/pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<SyllabusResponse>> uploadPdf(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "title",      required = false) String title,
            @RequestPart(value = "university", required = false) String university) throws Exception {

        SyllabusResponse res = syllabusService.uploadPdf(
                userDetails.getUsername(), file, title, university);
        return ResponseEntity.ok(ApiResponse.success("PDF uploaded and processed", res));
    }

    // Upload image
    @PostMapping(value = "/upload/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<SyllabusResponse>> uploadImage(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "title",      required = false) String title,
            @RequestPart(value = "university", required = false) String university) throws Exception {

        SyllabusResponse res = syllabusService.uploadImage(
                userDetails.getUsername(), file, title, university);
        return ResponseEntity.ok(ApiResponse.success("Image uploaded and processed", res));
    }

    // Paste raw text
    @PostMapping("/upload/text")
    public ResponseEntity<ApiResponse<SyllabusResponse>> uploadText(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam String text,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String university) {

        SyllabusResponse res = syllabusService.uploadText(
                userDetails.getUsername(), text, title, university);
        return ResponseEntity.ok(ApiResponse.success("Text processed", res));
    }

    // Get all user's syllabi
    @GetMapping
    public ResponseEntity<ApiResponse<List<SyllabusResponse>>> getMySyllabi(
            @AuthenticationPrincipal UserDetails userDetails) {

        List<SyllabusResponse> list = syllabusService.getUserSyllabi(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Syllabi fetched", list));
    }

    // Generate test from syllabus
    @PostMapping("/{syllabusId}/generate")
    public ResponseEntity<ApiResponse<TestResponse>> generateTest(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID syllabusId,
            @RequestBody SyllabusGenerateRequest request) {

        TestResponse test = syllabusService.generateTestFromSyllabus(
                userDetails.getUsername(),
                syllabusId,
                request.getDifficulty(),
                request.getQuestionsPerTopic(),
                request.getSelectedTopics()
        );
        return ResponseEntity.ok(ApiResponse.success("Test generated from syllabus", test));
    }
}

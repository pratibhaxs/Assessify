package com.assessment.controller;

import com.assessment.dto.request.ExplainAnswerRequest;
import com.assessment.dto.request.GenerateQuestionsRequest;
import com.assessment.dto.response.*;
import com.assessment.service.AiQuestionGeneratorService;
import com.assessment.service.AiRoadmapService;
import com.assessment.service.GeminiService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiController {

    private final AiQuestionGeneratorService questionGeneratorService;
    private final AiRoadmapService           roadmapService;
    private final GeminiService              geminiService;
    private final ObjectMapper               objectMapper = new ObjectMapper();

    // POST /api/ai/generate-questions
    @PostMapping("/generate-questions")
    public ResponseEntity<ApiResponse<TestResponse>> generateQuestions(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody GenerateQuestionsRequest request) {
        TestResponse test = questionGeneratorService.generateAndStartTest(
                userDetails.getUsername(),
                request.getTopicIds(),
                request.getDifficulty(),
                request.getCount()
        );
        return ResponseEntity.ok(ApiResponse.success("AI test generated", test));
    }

    // POST /api/ai/explain
    @PostMapping("/explain")
    public ResponseEntity<ApiResponse<ExplainAnswerResponse>> explainAnswer(
            @RequestBody ExplainAnswerRequest request) {
        String prompt = buildExplainPrompt(request);
        ExplainAnswerResponse response;
        try {
            String raw    = geminiService.generateText(prompt);
            JsonNode root = objectMapper.readTree(raw);
            List<String> steps = new ArrayList<>();
            root.path("steps").forEach(s -> steps.add(s.asText()));
            response = ExplainAnswerResponse.builder()
                    .steps(steps)
                    .summary(root.path("summary").asText(""))
                    .whyWrong(root.path("whyWrong").asText(null))
                    .correctOption(request.getCorrectOption())
                    .userWasCorrect(request.getCorrectOption() != null &&
                            request.getCorrectOption().equalsIgnoreCase(request.getSelectedOption()))
                    .build();
        } catch (Exception e) {
            log.error("Explain failed", e);
            response = ExplainAnswerResponse.builder()
                    .steps(List.of(request.getExistingExplanation() != null
                            ? request.getExistingExplanation()
                            : "The correct answer is option " + request.getCorrectOption()))
                    .summary("AI explanation unavailable. Please try again.")
                    .correctOption(request.getCorrectOption())
                    .userWasCorrect(false)
                    .build();
        }
        return ResponseEntity.ok(ApiResponse.success("Explanation generated", response));
    }

    // GET /api/ai/roadmap
    @GetMapping("/roadmap")
    public ResponseEntity<ApiResponse<RoadmapResponse>> getRoadmap(
            @AuthenticationPrincipal UserDetails userDetails) {
        RoadmapResponse roadmap = roadmapService.generateRoadmap(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Roadmap generated", roadmap));
    }

    // POST /api/ai/next-topics
    @PostMapping("/next-topics")
    public ResponseEntity<ApiResponse<Object>> getNextTopics(
            @RequestBody Map<String, Object> body) {

        @SuppressWarnings("unchecked")
        List<String> topicNames = (List<String>) body.get("topicNames");
        String subjectName      = (String) body.getOrDefault("subjectName", "this subject");

        if (topicNames == null || topicNames.isEmpty()) {
            return ResponseEntity.ok(ApiResponse.success("No topics", null));
        }

        String prompt = "A student just completed a test on these topics: " +
                String.join(", ", topicNames) + ".\n" +
                "Subject: " + subjectName + ".\n\n" +
                "Suggest the next 2-3 topics within the SAME subject (" + subjectName + ") " +
                "that logically follow. Do NOT suggest generic topics outside of " + subjectName + ".\n\n" +
                "Return ONLY valid JSON, no markdown:\n" +
                "{\n" +
                "  \"nextTopics\": [\n" +
                "    { \"topic\": \"topic name\", \"reason\": \"one sentence why\" },\n" +
                "    { \"topic\": \"topic name\", \"reason\": \"one sentence why\" }\n" +
                "  ]\n" +
                "}";

        try {
            String raw    = geminiService.generateText(prompt);
            Object parsed = objectMapper.readValue(raw, Object.class);
            return ResponseEntity.ok(ApiResponse.success("Next topics", parsed));
        } catch (Exception e) {
            log.error("Next topics generation failed", e);
            return ResponseEntity.ok(ApiResponse.success("Next topics", null));
        }
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private String buildExplainPrompt(ExplainAnswerRequest req) {
        boolean wasWrong = req.getSelectedOption() != null
                && !req.getSelectedOption().equalsIgnoreCase(req.getCorrectOption());

        return "You are an expert teacher. Explain the answer to this question clearly.\n\n" +
                "Question: " + req.getQuestionBody() + "\n\n" +
                "Options:\nA) " + req.getOptionA() + "\nB) " + req.getOptionB() +
                "\nC) " + req.getOptionC() + "\nD) " + req.getOptionD() + "\n\n" +
                "Correct answer: Option " + req.getCorrectOption() + "\n" +
                "Student's answer: Option " + (req.getSelectedOption() != null
                        ? req.getSelectedOption() : "Not answered") + "\n\n" +
                "Provide a clear, step-by-step explanation.\n" +
                (wasWrong ? "Also explain why option " + req.getSelectedOption() + " is wrong.\n" : "") +
                "\nReturn ONLY valid JSON, no markdown:\n" +
                "{\n" +
                "  \"steps\": [\"Step 1: ...\", \"Step 2: ...\"],\n" +
                "  \"summary\": \"brief conclusion\",\n" +
                "  \"whyWrong\": " + (wasWrong
                        ? "\"why option " + req.getSelectedOption() + " is incorrect\""
                        : "null") + "\n" +
                "}";
    }
}

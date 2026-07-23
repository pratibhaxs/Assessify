package com.assessment.service;

import com.assessment.dto.response.RoadmapResponse;
import com.assessment.entity.TopicConfidence;
import com.assessment.enums.ConfidenceTrend;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.TopicConfidenceRepository;
import com.assessment.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiRoadmapService {

    private final GeminiService              geminiService;
    private final TopicConfidenceRepository  confidenceRepository;
    private final UserRepository             userRepository;
    private final ObjectMapper               objectMapper = new ObjectMapper();

    public RoadmapResponse generateRoadmap(String userEmail) {
        var user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<TopicConfidence> allConfidence =
                confidenceRepository.findByUserIdOrderByScorePctAsc(user.getId());

        if (allConfidence.isEmpty()) {
            return RoadmapResponse.builder()
                    .steps(List.of())
                    .summary("Take some tests first to get a personalized roadmap!")
                    .generated(false)
                    .build();
        }

        // Categorize topics
        List<String> weakTopics = allConfidence.stream()
                .filter(tc -> tc.getScorePct() < 40 && tc.getTotalAttempts() > 0)
                .map(tc -> tc.getTopic().getName() + " (" + Math.round(tc.getScorePct()) + "%)")
                .collect(Collectors.toList());

        List<String> mediumTopics = allConfidence.stream()
                .filter(tc -> tc.getScorePct() >= 40 && tc.getScorePct() < 70)
                .map(tc -> tc.getTopic().getName() + " (" + Math.round(tc.getScorePct()) + "%)")
                .collect(Collectors.toList());

        List<String> strongTopics = allConfidence.stream()
                .filter(tc -> tc.getScorePct() >= 70)
                .map(tc -> tc.getTopic().getName())
                .collect(Collectors.toList());

        List<String> decliningTopics = allConfidence.stream()
                .filter(tc -> tc.getTrend() == ConfidenceTrend.DECLINING)
                .map(tc -> tc.getTopic().getName())
                .collect(Collectors.toList());

        String prompt = buildRoadmapPrompt(weakTopics, mediumTopics, strongTopics, decliningTopics);

        try {
            String raw      = geminiService.generateText(prompt);
            JsonNode root   = objectMapper.readTree(raw);

            List<RoadmapResponse.RoadmapStep> steps = new ArrayList<>();
            JsonNode stepsNode = root.path("roadmap");

            if (stepsNode.isArray()) {
                for (JsonNode stepNode : stepsNode) {
                    List<String> resources = new ArrayList<>();
                    stepNode.path("resources").forEach(r -> resources.add(r.asText()));

                    steps.add(RoadmapResponse.RoadmapStep.builder()
                            .step(stepNode.path("step").asInt())
                            .topic(stepNode.path("topic").asText())
                            .reason(stepNode.path("reason").asText())
                            .estimatedTime(stepNode.path("estimatedTime").asText())
                            .priority(stepNode.path("priority").asText("MEDIUM"))
                            .resources(resources)
                            .build());
                }
            }

            String summary = root.path("summary").asText("Focus on weak topics first.");

            return RoadmapResponse.builder()
                    .steps(steps)
                    .summary(summary)
                    .weakTopicsCount(weakTopics.size())
                    .mediumTopicsCount(mediumTopics.size())
                    .strongTopicsCount(strongTopics.size())
                    .generated(true)
                    .build();

        } catch (Exception e) {
            log.error("Roadmap generation failed", e);
            return RoadmapResponse.builder()
                    .steps(buildFallbackSteps(allConfidence))
                    .summary("Study your weak topics first, then review medium-level ones.")
                    .generated(false)
                    .build();
        }
    }

    private String buildRoadmapPrompt(List<String> weak, List<String> medium,
                                       List<String> strong, List<String> declining) {
        return """
            You are an expert learning coach. Create a personalized study roadmap.
            
            Student's performance data:
            - Weak topics (< 40%%): %s
            - Medium topics (40-70%%): %s
            - Strong topics (> 70%%): %s
            - Declining topics (getting worse): %s
            
            Create a step-by-step study roadmap prioritizing weak and declining topics.
            Include prerequisite ordering (e.g., learn GROUP BY before HAVING).
            
            Return ONLY valid JSON, no markdown:
            {
              "roadmap": [
                {
                  "step": 1,
                  "topic": "topic name",
                  "reason": "why study this now (be specific)",
                  "estimatedTime": "2-3 hours",
                  "priority": "HIGH",
                  "resources": ["specific suggestion 1", "specific suggestion 2"]
                }
              ],
              "summary": "2-3 sentence overall strategy"
            }
            
            Priority must be HIGH, MEDIUM, or LOW.
            Generate maximum 8 steps.
            """.formatted(
                weak.isEmpty()     ? "None" : String.join(", ", weak),
                medium.isEmpty()   ? "None" : String.join(", ", medium),
                strong.isEmpty()   ? "None" : String.join(", ", strong),
                declining.isEmpty()? "None" : String.join(", ", declining)
            );
    }

    // Simple fallback if Gemini fails
    private List<RoadmapResponse.RoadmapStep> buildFallbackSteps(
            List<TopicConfidence> confidences) {
        return confidences.stream()
                .filter(tc -> tc.getTotalAttempts() > 0)
                .sorted(Comparator.comparingDouble(TopicConfidence::getScorePct))
                .limit(6)
                .map(tc -> RoadmapResponse.RoadmapStep.builder()
                        .step(0)
                        .topic(tc.getTopic().getName())
                        .reason("Score: " + Math.round(tc.getScorePct()) + "% — needs improvement")
                        .estimatedTime("1-2 hours")
                        .priority(tc.getScorePct() < 40 ? "HIGH" : "MEDIUM")
                        .resources(List.of("Practice more questions on this topic"))
                        .build())
                .collect(Collectors.toList());
    }
}

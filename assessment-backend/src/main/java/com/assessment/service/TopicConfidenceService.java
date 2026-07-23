package com.assessment.service;

import com.assessment.dto.response.TopicConfidenceResponse;
import com.assessment.entity.*;
import com.assessment.enums.ConfidenceTrend;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TopicConfidenceService {

    private final TopicConfidenceRepository confidenceRepository;
    private final UserRepository userRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;

    // ── Called by AssessmentService after every test submission ──────────────

    @Transactional
    public void updateConfidenceFromScores(UUID userId, List<Score> scores) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Group scores by topic
        Map<UUID, List<Score>> byTopic = scores.stream()
                .collect(Collectors.groupingBy(s -> s.getQuestion().getTopic().getId()));

        for (Map.Entry<UUID, List<Score>> entry : byTopic.entrySet()) {
            UUID topicId      = entry.getKey();
            List<Score> topicScores = entry.getValue();

            int attempted = topicScores.size();
            int correct   = (int) topicScores.stream().filter(Score::getIsCorrect).count();

            TopicConfidence tc = confidenceRepository
                    .findByUserIdAndTopicId(userId, topicId)
                    .orElseGet(() -> {
                        Topic topic = topicRepository.findById(topicId)
                                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));
                        return TopicConfidence.builder()
                                .user(user)
                                .topic(topic)
                                .build();
                    });

            double oldScore = tc.getScorePct();

            // Cumulative update
            int newTotal   = tc.getTotalAttempts() + attempted;
            int newCorrect = tc.getCorrectCount()  + correct;
            double newScore = newTotal > 0
                    ? Math.round((newCorrect * 100.0 / newTotal) * 100.0) / 100.0
                    : 0.0;

            tc.setPreviousScorePct(oldScore);
            tc.setTotalAttempts(newTotal);
            tc.setCorrectCount(newCorrect);
            tc.setScorePct(newScore);
            tc.setTrend(computeTrend(oldScore, newScore, tc.getTotalAttempts()));

            confidenceRepository.save(tc);
        }
    }

    // ── Fetch confidence for all topics in a subject ──────────────────────────

    public TopicConfidenceResponse.SubjectConfidenceMap getConfidenceForSubject(
            String userEmail, UUID subjectId) {

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        // All topics in the subject
        List<Topic> allTopics = topicRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId);

        // Existing confidence records
        Map<UUID, TopicConfidence> confidenceMap = confidenceRepository
                .findByUserIdAndSubjectId(user.getId(), subjectId)
                .stream()
                .collect(Collectors.toMap(tc -> tc.getTopic().getId(), tc -> tc));

        // Build response — include topics with NO record yet (NEW)
        List<TopicConfidenceResponse> topicResponses = allTopics.stream()
                .map(topic -> {
                    TopicConfidence tc = confidenceMap.get(topic.getId());
                    if (tc != null) {
                        return mapToResponse(tc);
                    } else {
                        return TopicConfidenceResponse.builder()
                                .topicId(topic.getId())
                                .topicName(topic.getName())
                                .subjectId(topic.getSubject().getId())
                                .subjectName(topic.getSubject().getName())
                                .scorePct(0)
                                .totalAttempts(0)
                                .correctCount(0)
                                .trend(ConfidenceTrend.NEW)
                                .level("new")
                                .trendIcon("✦")
                                .build();
                    }
                })
                .collect(Collectors.toList());

        // Summary stats
        long weakCount   = topicResponses.stream().filter(t -> "weak".equals(t.getLevel())).count();
        long strongCount = topicResponses.stream().filter(t -> "strong".equals(t.getLevel())).count();
        long newCount    = topicResponses.stream().filter(t -> "new".equals(t.getLevel())).count();
        double avgConf   = topicResponses.stream()
                .mapToDouble(TopicConfidenceResponse::getScorePct)
                .average()
                .orElse(0);

        return TopicConfidenceResponse.SubjectConfidenceMap.builder()
                .subjectId(subjectId)
                .topics(topicResponses)
                .avgConfidence(Math.round(avgConf * 100.0) / 100.0)
                .weakCount((int) weakCount)
                .strongCount((int) strongCount)
                .newCount((int) newCount)
                .build();
    }

    // ── Fetch weak topic IDs for quick "practice weak topics" ────────────────

    public List<UUID> getWeakTopicIds(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return confidenceRepository.findWeakTopicsByUserId(user.getId())
                .stream()
                .map(tc -> tc.getTopic().getId())
                .collect(Collectors.toList());
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private ConfidenceTrend computeTrend(double oldScore, double newScore, int totalAttempts) {
        if (totalAttempts <= 0) return ConfidenceTrend.NEW;
        double delta = newScore - oldScore;
        if (delta > 5)  return ConfidenceTrend.IMPROVING;
        if (delta < -5) return ConfidenceTrend.DECLINING;
        return ConfidenceTrend.STABLE;
    }

    private String computeLevel(double score, int attempts) {
        if (attempts == 0)  return "new";
        if (score < 40)     return "weak";
        if (score < 70)     return "medium";
        return "strong";
    }

    private String trendIcon(ConfidenceTrend trend) {
        return switch (trend) {
            case IMPROVING -> "↑";
            case DECLINING -> "↓";
            case STABLE    -> "→";
            case NEW       -> "✦";
        };
    }

    public TopicConfidenceResponse mapToResponse(TopicConfidence tc) {
        return TopicConfidenceResponse.builder()
                .topicId(tc.getTopic().getId())
                .topicName(tc.getTopic().getName())
                .subjectId(tc.getTopic().getSubject().getId())
                .subjectName(tc.getTopic().getSubject().getName())
                .scorePct(tc.getScorePct())
                .totalAttempts(tc.getTotalAttempts())
                .correctCount(tc.getCorrectCount())
                .trend(tc.getTrend())
                .lastTested(tc.getLastTested())
                .level(computeLevel(tc.getScorePct(), tc.getTotalAttempts()))
                .trendIcon(trendIcon(tc.getTrend()))
                .build();
    }
}

package com.assessment.service;

import com.assessment.dto.response.AnalyticsResponse;
import com.assessment.entity.Score;
import com.assessment.entity.Test;
import com.assessment.entity.User;
import com.assessment.enums.TestStatus;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.ScoreRepository;
import com.assessment.repository.TestRepository;
import com.assessment.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final UserRepository userRepository;
    private final TestRepository testRepository;
    private final ScoreRepository scoreRepository;

    public AnalyticsResponse getAnalytics(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Test> completedTests = testRepository
                .findByUserIdAndStatusOrderByStartedAtAsc(user.getId(), TestStatus.COMPLETED);

        if (completedTests.isEmpty()) {
            return AnalyticsResponse.builder()
                    .totalTestsTaken(0)
                    .totalQuestionsAttempted(0)
                    .overallAccuracy(0)
                    .bestScore(0)
                    .averageScore(0)
                    .scoreTrend(List.of())
                    .topicAccuracy(Map.of())
                    .difficultyBreakdown(Map.of())
                    .weakTopics(List.of())
                    .strongTopics(List.of())
                    .build();
        }

        List<Score> allScores = scoreRepository.findByUserId(user.getId());

        // Score trend (per test)
        List<AnalyticsResponse.ScoreTrend> trend = completedTests.stream()
                .filter(t -> t.getScorePercentage() != null)
                .map(t -> AnalyticsResponse.ScoreTrend.builder()
                        .date(t.getSubmittedAt())
                        .score(t.getScorePercentage())
                        .difficulty(t.getDifficulty().name())
                        .build())
                .collect(Collectors.toList());

        // Overall stats
        double avg  = trend.stream().mapToDouble(AnalyticsResponse.ScoreTrend::getScore).average().orElse(0);
        double best = trend.stream().mapToDouble(AnalyticsResponse.ScoreTrend::getScore).max().orElse(0);
        long totalCorrect = allScores.stream().filter(Score::getIsCorrect).count();
        double overallAcc = allScores.isEmpty() ? 0 :
                Math.round((totalCorrect * 100.0 / allScores.size()) * 100.0) / 100.0;

        // Topic-wise accuracy
        Map<String, List<Score>> byTopic = allScores.stream()
                .collect(Collectors.groupingBy(s -> s.getQuestion().getTopic().getName()));

        Map<String, Double> topicAcc = new LinkedHashMap<>();
        byTopic.forEach((topic, scores) -> {
            long tc  = scores.stream().filter(Score::getIsCorrect).count();
            double a = Math.round((tc * 100.0 / scores.size()) * 100.0) / 100.0;
            topicAcc.put(topic, a);
        });

        // Weak topics (< 50%)
        List<AnalyticsResponse.WeakTopic> weakTopics = byTopic.entrySet().stream()
                .filter(e -> {
                    long tc  = e.getValue().stream().filter(Score::getIsCorrect).count();
                    double a = tc * 100.0 / e.getValue().size();
                    return a < 50;
                })
                .map(e -> {
                    long tc  = e.getValue().stream().filter(Score::getIsCorrect).count();
                    double a = Math.round((tc * 100.0 / e.getValue().size()) * 100.0) / 100.0;
                    String subject = e.getValue().get(0).getQuestion().getTopic().getSubject().getName();
                    return AnalyticsResponse.WeakTopic.builder()
                            .topicName(e.getKey())
                            .subjectName(subject)
                            .accuracy(a)
                            .attempts(e.getValue().size())
                            .build();
                })
                .sorted(Comparator.comparingDouble(AnalyticsResponse.WeakTopic::getAccuracy))
                .collect(Collectors.toList());

        // Strong topics (>= 80%)
        List<String> strongTopics = byTopic.entrySet().stream()
                .filter(e -> {
                    long tc  = e.getValue().stream().filter(Score::getIsCorrect).count();
                    double a = tc * 100.0 / e.getValue().size();
                    return a >= 80;
                })
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());

        // Difficulty breakdown
        Map<String, Integer> diffBreakdown = completedTests.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getDifficulty().name(),
                        Collectors.collectingAndThen(Collectors.counting(), Long::intValue)
                ));

        return AnalyticsResponse.builder()
                .totalTestsTaken(completedTests.size())
                .totalQuestionsAttempted(allScores.size())
                .overallAccuracy(overallAcc)
                .bestScore(Math.round(best * 100.0) / 100.0)
                .averageScore(Math.round(avg * 100.0) / 100.0)
                .scoreTrend(trend)
                .topicAccuracy(topicAcc)
                .difficultyBreakdown(diffBreakdown)
                .weakTopics(weakTopics)
                .strongTopics(strongTopics)
                .build();
    }
}

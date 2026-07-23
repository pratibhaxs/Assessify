package com.assessment.service;

import com.assessment.dto.request.StartTestRequest;
import com.assessment.dto.request.SubmitTestRequest;
import com.assessment.dto.response.ResultResponse;
import com.assessment.dto.response.TestResponse;
import com.assessment.entity.*;
import com.assessment.enums.Difficulty;
import com.assessment.enums.QuestionType;
import com.assessment.enums.TestStatus;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Collections;

@Service
@RequiredArgsConstructor
@Slf4j
public class AssessmentService {

    private final TestRepository           testRepository;
    private final TopicRepository          topicRepository;
    private final QuestionRepository       questionRepository;
    private final ScoreRepository          scoreRepository;
    private final UserRepository           userRepository;
    private final BookmarkRepository       bookmarkRepository;
    private final TopicConfidenceService   topicConfidenceService;
    private final AiQuestionGeneratorService aiQuestionGeneratorService;

    @Transactional
    public TestResponse startTest(String userEmail, StartTestRequest request) {
        User user = findUser(userEmail);

        List<Topic> topics = topicRepository.findAllById(request.getTopicIds());
        if (topics.isEmpty()) throw new BadRequestException("No valid topics found");

        List<Question> questions = questionRepository.findRandomByTopicIdsAndDifficulty(
                request.getTopicIds(),
                request.getDifficulty().name(),
                request.getQuestionCount()
        );

        if (questions.isEmpty()) {
    questions = questionRepository.findRandomByTopicIds(
            request.getTopicIds(), request.getQuestionCount());
}

List<Question> finalQuestions = new ArrayList<>(questions);

int gap = request.getQuestionCount() - finalQuestions.size();
if (gap > 0) {
    log.info("DB has {}/{} — generating {} with Gemini", finalQuestions.size(), request.getQuestionCount(), gap);
    try {
        String topicNames  = topics.stream().map(Topic::getName).collect(Collectors.joining(", "));
        String subjectName = topics.get(0).getSubject().getName();
        List<Question> aiQuestions = aiQuestionGeneratorService.generateForSyllabusTopic(
                topics.get(0), topicNames, subjectName, request.getDifficulty(), gap);
        finalQuestions.addAll(aiQuestions);
    } catch (Exception e) {
        log.warn("Gemini fallback failed: {}", e.getMessage());
    }
}

if (finalQuestions.isEmpty()) {
    throw new BadRequestException(
        "No questions available. Add questions or configure Gemini API key.");
}

Collections.shuffle(finalQuestions);

        

        Test test = Test.builder()
                .user(user)
                .topics(topics)
                .questions(finalQuestions)
                .difficulty(request.getDifficulty())
                .status(TestStatus.IN_PROGRESS)
                .timeLimitSec(request.getTimeLimitSec())
                .build();

        testRepository.save(test);

        Difficulty recommended = computeAdaptiveDifficulty(user.getId(), request.getTopicIds());

        TestResponse response = mapToTestResponse(test);
        response.setRecommendedNextDifficulty(recommended);
        response.setAdaptiveMessage(buildAdaptiveMessage(recommended, request.getDifficulty()));
        return response;
    }

    @Transactional
    public ResultResponse submitTest(String userEmail, UUID testId, SubmitTestRequest request) {
        User user = findUser(userEmail);

        Test test = testRepository.findByIdAndUserId(testId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Test not found"));

        if (test.getStatus() == TestStatus.COMPLETED) {
            throw new BadRequestException("Test already submitted");
        }

        Map<UUID, SubmitTestRequest.AnswerEntry> answerMap = request.getAnswers().stream()
                .collect(Collectors.toMap(
                        SubmitTestRequest.AnswerEntry::getQuestionId,
                        a -> a,
                        (a, b) -> a
                ));

        List<Score> scores = new ArrayList<>();
        for (Question question : test.getQuestions()) {
            SubmitTestRequest.AnswerEntry entry = answerMap.get(question.getId());
            String selected      = entry != null ? entry.getSelectedOption()  : null;
            String writtenAnswer = entry != null ? entry.getWrittenAnswer()   : null;

            boolean correct;
            if (question.getQuestionType() == QuestionType.MCQ) {
                correct = selected != null &&
                          selected.equalsIgnoreCase(question.getCorrectOption());
            } else {
                correct = writtenAnswer != null && !writtenAnswer.isBlank();
            }

            scores.add(Score.builder()
                    .test(test)
                    .user(user)
                    .question(question)
                    .selectedOption(selected)
                    .writtenAnswer(writtenAnswer)
                    .isCorrect(correct)
                    .timeTakenSec(entry != null ? entry.getTimeTakenSec() : null)
                    .build());
        }

        scoreRepository.saveAll(scores);

        int total   = scores.size();
        int correct = (int) scores.stream().filter(Score::getIsCorrect).count();
        double pct  = total > 0 ? Math.round((correct * 100.0 / total) * 100.0) / 100.0 : 0;

        test.setStatus(TestStatus.COMPLETED);
        test.setSubmittedAt(LocalDateTime.now());
        test.setScorePercentage(pct);
        testRepository.save(test);

        // ── Phase 3: update topic confidence after every submission ───────────
        try {
            topicConfidenceService.updateConfidenceFromScores(user.getId(), scores);
        } catch (Exception e) {
            log.warn("Confidence update failed (non-critical): {}", e.getMessage());
        }

        Difficulty nextDiff = computeAdaptiveDifficulty(user.getId(),
                test.getTopics().stream().map(Topic::getId).collect(Collectors.toList()));

        Set<UUID> bookmarkedIds = bookmarkRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(b -> b.getQuestion().getId())
                .collect(Collectors.toSet());

        return buildResultResponse(test, scores, nextDiff, bookmarkedIds);
    }

    public ResultResponse getResult(String userEmail, UUID testId) {
        User user = findUser(userEmail);

        Test test = testRepository.findByIdAndUserId(testId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Test not found"));

        if (test.getStatus() != TestStatus.COMPLETED) {
            throw new BadRequestException("Test not yet submitted");
        }

        List<Score> scores = scoreRepository.findByTestIdWithDetails(testId);

        Set<UUID> bookmarkedIds = bookmarkRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(b -> b.getQuestion().getId())
                .collect(Collectors.toSet());

        return buildResultResponse(test, scores, null, bookmarkedIds);
    }

    public List<TestResponse> getHistory(String userEmail) {
        User user = findUser(userEmail);
        return testRepository.findByUserIdOrderByStartedAtDesc(user.getId())
                .stream()
                .map(this::mapToTestResponse)
                .collect(Collectors.toList());
    }

    // ── Adaptive difficulty ───────────────────────────────────────────────────

    public Difficulty computeAdaptiveDifficulty(UUID userId, List<UUID> topicIds) {
        List<Test> recentTests = testRepository
                .findByUserIdAndStatusOrderByStartedAtAsc(userId, TestStatus.COMPLETED)
                .stream()
                .filter(t -> t.getTopics().stream()
                        .anyMatch(topic -> topicIds.contains(topic.getId())))
                .collect(Collectors.toList());

        if (recentTests.isEmpty()) return Difficulty.BEGINNER;

        int from = Math.max(0, recentTests.size() - 3);
        double avg = recentTests.subList(from, recentTests.size())
                .stream()
                .filter(t -> t.getScorePercentage() != null)
                .mapToDouble(Test::getScorePercentage)
                .average()
                .orElse(0);

        if (avg >= 70) return Difficulty.ADVANCED;
        if (avg >= 40) return Difficulty.INTERMEDIATE;
        return Difficulty.BEGINNER;
    }

    private String buildAdaptiveMessage(Difficulty recommended, Difficulty current) {
        if (recommended == current) return null;
        return switch (recommended) {
            case ADVANCED     -> "Great performance! Try Advanced difficulty next.";
            case INTERMEDIATE -> "Keep it up! Intermediate level will challenge you more.";
            case BEGINNER     -> "Start with Beginner to build your foundation.";
        };
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public TestResponse mapToTestResponse(Test test) {
        List<TestResponse.QuestionResponse> qrs = test.getQuestions().stream()
                .map(q -> TestResponse.QuestionResponse.builder()
                        .questionId(q.getId())
                        .body(q.getBody())
                        .questionType(q.getQuestionType())
                        .optionA(q.getOptionA())
                        .optionB(q.getOptionB())
                        .optionC(q.getOptionC())
                        .optionD(q.getOptionD())
                        .difficulty(q.getDifficulty())
                        .topicName(q.getTopic().getName())
                        .codeTemplate(q.getCodeTemplate())
                        .expectedOutput(q.getExpectedOutput())
                        .build())
                .collect(Collectors.toList());

        return TestResponse.builder()
                .testId(test.getId())
                .difficulty(test.getDifficulty())
                .status(test.getStatus())
                .timeLimitSec(test.getTimeLimitSec())
                .startedAt(test.getStartedAt())
                .scorePercentage(test.getScorePercentage())
                .questions(qrs)
                .build();
    }

    private ResultResponse buildResultResponse(Test test, List<Score> scores,
                                               Difficulty nextDiff, Set<UUID> bookmarkedIds) {
        int total   = scores.size();
        int correct = (int) scores.stream().filter(Score::getIsCorrect).count();
        int skipped = (int) scores.stream()
                .filter(s -> s.getSelectedOption() == null && s.getWrittenAnswer() == null)
                .count();
        int wrong   = total - correct - skipped;
        double pct  = total > 0 ? Math.round((correct * 100.0 / total) * 100.0) / 100.0 : 0;

        Map<String, List<Score>> byTopic = scores.stream()
                .collect(Collectors.groupingBy(s -> s.getQuestion().getTopic().getName()));

        Map<String, Double> topicAccuracy = new LinkedHashMap<>();
        byTopic.forEach((topic, ts) -> {
            long tc  = ts.stream().filter(Score::getIsCorrect).count();
            double a = Math.round((tc * 100.0 / ts.size()) * 100.0) / 100.0;
            topicAccuracy.put(topic, a);
        });

        List<ResultResponse.QuestionResult> results = scores.stream()
                .map(s -> {
                    Question q = s.getQuestion();
                    return ResultResponse.QuestionResult.builder()
                            .questionId(q.getId())
                            .questionType(q.getQuestionType())
                            .body(q.getBody())
                            .optionA(q.getOptionA())
                            .optionB(q.getOptionB())
                            .optionC(q.getOptionC())
                            .optionD(q.getOptionD())
                            .correctOption(q.getCorrectOption())
                            .selectedOption(s.getSelectedOption())
                            .writtenAnswer(s.getWrittenAnswer())
                            .isCorrect(s.getIsCorrect())
                            .explanation(q.getExplanation())
                            .topicName(q.getTopic().getName())
                            .subjectName(q.getTopic().getSubject().getName())
                            .isBookmarked(bookmarkedIds.contains(q.getId()))
                            .build();
                })
                .collect(Collectors.toList());

        String adaptiveMsg = nextDiff != null
                ? buildAdaptiveMessage(nextDiff, test.getDifficulty()) : null;

        return ResultResponse.builder()
                .testId(test.getId())
                .totalQuestions(total)
                .correctAnswers(correct)
                .wrongAnswers(wrong)
                .skippedAnswers(skipped)
                .scorePercentage(pct)
                .submittedAt(test.getSubmittedAt())
                .topicWiseAccuracy(topicAccuracy)
                .recommendedNextDifficulty(nextDiff != null ? nextDiff.name() : null)
                .adaptiveMessage(adaptiveMsg)
                .questionResults(results)
                .build();
    }
}

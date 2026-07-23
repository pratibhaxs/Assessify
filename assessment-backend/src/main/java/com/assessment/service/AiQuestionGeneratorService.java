package com.assessment.service;

import com.assessment.dto.response.TestResponse;
import com.assessment.entity.*;
import com.assessment.enums.Difficulty;
import com.assessment.enums.QuestionType;
import com.assessment.enums.TestStatus;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiQuestionGeneratorService {

    private final GeminiService      geminiService;
    private final TopicRepository    topicRepository;
    private final QuestionRepository questionRepository;
    private final TestRepository     testRepository;
    private final UserRepository     userRepository;
    private final ObjectMapper       objectMapper = new ObjectMapper();

    // ── Generate questions and start a test ──────────────────────────────────

    @Transactional
    public TestResponse generateAndStartTest(
            String userEmail, List<UUID> topicIds, Difficulty difficulty, int count) {

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Topic> topics = topicRepository.findAllById(topicIds);
        if (topics.isEmpty()) throw new BadRequestException("No valid topics found");

        String topicNames  = topics.stream().map(Topic::getName).collect(Collectors.joining(", "));
        String subjectName = topics.get(0).getSubject().getName();

        List<Question> questions = generateAndSaveQuestions(
                topics.get(0), topicNames, subjectName, difficulty, count, QuestionType.MCQ);

        if (questions.isEmpty()) {
            throw new BadRequestException("AI could not generate questions. Try again.");
        }

        Test test = Test.builder()
                .user(user)
                .topics(topics)
                .questions(questions)
                .difficulty(difficulty)
                .status(TestStatus.IN_PROGRESS)
                .timeLimitSec(1800)
                .build();
        testRepository.save(test);

        return buildTestResponse(test);
    }

    // ── Generate questions for syllabus topic ────────────────────────────────

    @Transactional
    public List<Question> generateForSyllabusTopic(
            Topic topic, String topicLabel, String subjectContext,
            Difficulty difficulty, int count) {
        return generateAndSaveQuestions(
                topic, topicLabel, subjectContext, difficulty, count, QuestionType.MCQ);
    }

    // ── Generate questions with specific type ─────────────────────────────────

    @Transactional
    public List<Question> generateForSyllabusTopicWithType(
            Topic topic, String topicLabel, String subjectContext,
            Difficulty difficulty, int count, QuestionType questionType) {
        return generateAndSaveQuestions(
                topic, topicLabel, subjectContext, difficulty, count, questionType);
    }

    // ── Core generation logic ─────────────────────────────────────────────────

    private List<Question> generateAndSaveQuestions(
            Topic topic, String topicNames, String subject,
            Difficulty difficulty, int count, QuestionType questionType) {

        String prompt = buildQuestionPrompt(topicNames, subject, difficulty, count, questionType);

        try {
            String raw = geminiService.generateText(prompt);
            List<Map<String, String>> parsed = objectMapper.readValue(
                    raw, new TypeReference<>() {});

            List<Question> questions = new ArrayList<>();
            for (Map<String, String> q : parsed) {

                Question.QuestionBuilder builder = Question.builder()
                        .body(q.getOrDefault("body", "Question unavailable"))
                        .topic(topic)
                        .difficulty(difficulty)
                        .questionType(questionType)
                        .explanation(q.getOrDefault("explanation", ""))
                        .isAiGenerated(true);

                if (questionType == QuestionType.MCQ) {
                    String correctOpt = q.get("correctOption") != null
                            ? q.get("correctOption").toUpperCase().trim() : "A";
                    if (!List.of("A", "B", "C", "D").contains(correctOpt)) correctOpt = "A";

                    builder
                        .optionA(q.getOrDefault("optionA", "Option A"))
                        .optionB(q.getOrDefault("optionB", "Option B"))
                        .optionC(q.getOrDefault("optionC", "Option C"))
                        .optionD(q.getOrDefault("optionD", "Option D"))
                        .correctOption(correctOpt);

                } else if (questionType == QuestionType.CODING) {
                    builder
                        .correctOption(q.getOrDefault("correctOption", ""))
                        .codeTemplate(q.getOrDefault("codeTemplate", ""))
                        .expectedOutput(q.getOrDefault("expectedOutput", ""));

                } else {
                    // DESCRIPTIVE
                    builder.correctOption(q.getOrDefault("correctOption", ""));
                }

                questions.add(builder.build());
            }

            return questionRepository.saveAll(questions);

        } catch (Exception e) {
            log.error("Failed to parse AI questions: {}", e.getMessage());
            return List.of();
        }
    }

    // ── Prompt builders ───────────────────────────────────────────────────────

    private String buildQuestionPrompt(
            String topics, String subject, Difficulty difficulty, int count, QuestionType type) {

        String levelDesc = switch (difficulty) {
            case BEGINNER     -> "basic, definition-level, suitable for beginners";
            case INTERMEDIATE -> "moderate complexity, requiring understanding and application";
            case ADVANCED     -> "advanced, requiring deep analysis and problem-solving";
        };

        if (type == QuestionType.CODING) {
            return "You are an expert programming instructor creating coding questions.\n\n" +
                "Generate exactly " + count + " coding questions on these topics: " + topics + "\n" +
                "Subject: " + subject + "\n" +
                "Difficulty: " + difficulty.name() + " (" + levelDesc + ")\n\n" +
                "CRITICAL RULES:\n" +
                "1. Return ONLY a valid JSON array. No markdown, no code blocks, no preamble.\n" +
                "2. Each question must require writing actual code to solve.\n" +
                "3. correctOption should be the complete working solution.\n" +
                "4. codeTemplate is starter code shown to the student.\n" +
                "5. expectedOutput is what the program should print.\n\n" +
                "JSON format (return ONLY this):\n" +
                "[\n" +
                "  {\n" +
                "    \"body\": \"Write a program that takes an integer n and prints its factorial.\",\n" +
                "    \"correctOption\": \"n = int(input())\\nresult = 1\\nfor i in range(1, n+1):\\n    result *= i\\nprint(result)\",\n" +
                "    \"codeTemplate\": \"n = int(input())\\n# Write your solution here\",\n" +
                "    \"expectedOutput\": \"For input 5, output is 120\",\n" +
                "    \"explanation\": \"Multiply numbers 1 to n using a loop.\"\n" +
                "  }\n" +
                "]";
        }

        return "You are an expert educator creating exam questions.\n\n" +
            "Generate exactly " + count + " multiple choice questions on these topics: " + topics + "\n" +
            "Subject: " + subject + "\n" +
            "Difficulty: " + difficulty.name() + " (" + levelDesc + ")\n\n" +
            "CRITICAL RULES:\n" +
            "1. Return ONLY a valid JSON array. No markdown, no code blocks, no preamble.\n" +
            "2. Each question must have exactly 4 distinct options.\n" +
            "3. correctOption must be exactly \"A\", \"B\", \"C\", or \"D\".\n\n" +
            "JSON format (return ONLY this):\n" +
            "[\n" +
            "  {\n" +
            "    \"body\": \"question text\",\n" +
            "    \"optionA\": \"first option\",\n" +
            "    \"optionB\": \"second option\",\n" +
            "    \"optionC\": \"third option\",\n" +
            "    \"optionD\": \"fourth option\",\n" +
            "    \"correctOption\": \"A\",\n" +
            "    \"explanation\": \"why this answer is correct\"\n" +
            "  }\n" +
            "]";
    }

    // ── Build test response ───────────────────────────────────────────────────

    private TestResponse buildTestResponse(Test test) {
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
                .questions(qrs)
                .build();
    }
}
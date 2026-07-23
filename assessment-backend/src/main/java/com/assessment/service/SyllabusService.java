package com.assessment.service;

import com.assessment.dto.response.SyllabusResponse;
import com.assessment.dto.response.TestResponse;
import com.assessment.entity.*;
import com.assessment.enums.*;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SyllabusService {

    private final GeminiService              geminiService;
    private final AiQuestionGeneratorService questionGeneratorService;
    private final SyllabusRepository         syllabusRepository;
    private final UserRepository             userRepository;
    private final SubjectRepository          subjectRepository;
    private final TopicRepository            topicRepository;
    private final TestRepository             testRepository;
    private final ObjectMapper               objectMapper = new ObjectMapper();

    // ── Upload PDF ────────────────────────────────────────────────────────────

    @Transactional
    public SyllabusResponse uploadPdf(String userEmail, MultipartFile file,
                                      String title, String university) throws Exception {
        validateFileType(file, "application/pdf");
        String text = extractTextFromPdf(file.getBytes());
        return processSyllabus(userEmail, text, SyllabusSourceType.PDF, title, university);
    }

    // ── Upload image ──────────────────────────────────────────────────────────

    @Transactional
    public SyllabusResponse uploadImage(String userEmail, MultipartFile file,
                                        String title, String university) throws Exception {
        String mimeType = file.getContentType();
        if (mimeType == null || (!mimeType.startsWith("image/"))) {
            throw new BadRequestException("Only image files are supported");
        }

        // Use Gemini vision to extract text from image
        String prompt = "Extract all text from this syllabus image exactly as written. " +
                        "Include all topics, units, chapters, and subtopics.";
        String text = geminiService.generateWithImage(prompt, file.getBytes(), mimeType);

        return processSyllabus(userEmail, text, SyllabusSourceType.IMAGE, title, university);
    }

    // ── Paste raw text ────────────────────────────────────────────────────────

    @Transactional
    public SyllabusResponse uploadText(String userEmail, String text,
                                       String title, String university) {
        if (text == null || text.isBlank()) {
            throw new BadRequestException("Syllabus text cannot be empty");
        }
        return processSyllabus(userEmail, text, SyllabusSourceType.TEXT, title, university);
    }

    // ── Get user's syllabi ────────────────────────────────────────────────────

    public List<SyllabusResponse> getUserSyllabi(String userEmail) {
        User user = findUser(userEmail);
        return syllabusRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ── Generate test from syllabus ───────────────────────────────────────────

    @Transactional
    public TestResponse generateTestFromSyllabus(String userEmail, UUID syllabusId,
                                                  Difficulty difficulty, int questionsPerTopic,
                                                  List<String> selectedTopics) {
        User user = findUser(userEmail);

        Syllabus syllabus = syllabusRepository.findByIdAndUserId(syllabusId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Syllabus not found"));

        if (syllabus.getStatus() != SyllabusStatus.PROCESSED) {
            throw new BadRequestException("Syllabus topics not extracted yet");
        }

        // Parse extracted topics
        List<Map<String, Object>> units = parseExtractedTopics(syllabus.getExtractedTopics());

        // Find or create a subject for this syllabus
        String subjectName = "[Syllabus] " + (syllabus.getTitle() != null
                ? syllabus.getTitle() : "Uploaded Syllabus");

        Subject subject = subjectRepository.findByCode("SYL-" + syllabusId.toString().substring(0, 8))
                .orElseGet(() -> subjectRepository.save(Subject.builder()
                        .name(subjectName)
                        .code("SYL-" + syllabusId.toString().substring(0, 8))
                        .description("Auto-generated from uploaded syllabus")
                        .build()));

        // Generate questions for each selected topic
        List<Question>  allQuestions = new ArrayList<>();
        List<Topic>     allTopics    = new ArrayList<>();

        for (Map<String, Object> unit : units) {
            @SuppressWarnings("unchecked")
            List<String> topicsInUnit = (List<String>) unit.getOrDefault("topics", List.of());

            for (String topicName : topicsInUnit) {
                // Filter by selected topics if specified
                if (!selectedTopics.isEmpty() && !selectedTopics.contains(topicName)) continue;

                // Find or create topic in DB
                Topic topic = topicRepository
                        .findAll()
                        .stream()
                        .filter(t -> t.getName().equals(topicName)
                                  && t.getSubject().getId().equals(subject.getId()))
                        .findFirst()
                        .orElseGet(() -> topicRepository.save(Topic.builder()
                                .name(topicName)
                                .subject(subject)
                                .description("From syllabus: " + syllabus.getTitle())
                                .orderIndex(0)
                                .build()));

                allTopics.add(topic);

                // Generate questions for this topic
                List<Question> questions = questionGeneratorService.generateForSyllabusTopic(
                        topic, topicName, subjectName, difficulty, questionsPerTopic);

                allQuestions.addAll(questions);
            }
        }

        if (allQuestions.isEmpty()) {
            throw new BadRequestException("Could not generate questions. Please try again.");
        }

        // Cap at 30 questions total
        if (allQuestions.size() > 30) {
            Collections.shuffle(allQuestions);
            allQuestions = allQuestions.subList(0, 30);
        }

        Test test = Test.builder()
                .user(user)
                .topics(allTopics)
                .questions(allQuestions)
                .difficulty(difficulty)
                .status(TestStatus.IN_PROGRESS)
                .timeLimitSec(allQuestions.size() * 120) // 2 min per question
                .build();

        testRepository.save(test);

        return buildTestResponse(test);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private SyllabusResponse processSyllabus(String userEmail, String rawText,
                                              SyllabusSourceType type,
                                              String title, String university) {
        User user = findUser(userEmail);

        Syllabus syllabus = Syllabus.builder()
                .user(user)
                .sourceType(type)
                .rawContent(rawText)
                .title(title)
                .university(university)
                .status(SyllabusStatus.PROCESSING)
                .build();
        syllabusRepository.save(syllabus);

        // Extract topics via Gemini
        try {
            String extractedJson = extractTopicsWithGemini(rawText);
            syllabus.setExtractedTopics(extractedJson);
            syllabus.setStatus(SyllabusStatus.PROCESSED);
        } catch (Exception e) {
            log.error("Topic extraction failed", e);
            syllabus.setStatus(SyllabusStatus.FAILED);
            syllabus.setErrorMessage(e.getMessage());
        }

        syllabusRepository.save(syllabus);
        return mapToResponse(syllabus);
    }

    private String extractTopicsWithGemini(String syllabusText) {
        // Truncate if too long
        if (syllabusText.length() > 8000) {
            syllabusText = syllabusText.substring(0, 8000);
        }

        String prompt = """
            Extract all topics and subtopics from the following syllabus.
            
            Return ONLY a valid JSON array. No markdown, no explanation, just raw JSON.
            
            Format:
            [
              {
                "unitName": "Unit 1: Introduction to Databases",
                "topics": ["Introduction", "Data Models", "Database Architecture"],
                "subtopics": {
                  "Introduction": ["What is a database", "DBMS vs File System"],
                  "Data Models": ["Relational Model", "ER Model"]
                }
              }
            ]
            
            Syllabus:
            %s
            """.formatted(syllabusText);

        return geminiService.generateText(prompt);
    }

    private String extractTextFromPdf(byte[] pdfBytes) throws Exception {
        try (PDDocument document = org.apache.pdfbox.Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        }
    }

    private void validateFileType(MultipartFile file, String expectedType) {
        if (file.isEmpty()) throw new BadRequestException("File is empty");
        String contentType = file.getContentType();
        if (!expectedType.equals(contentType)) {
            throw new BadRequestException("Expected " + expectedType + " but got " + contentType);
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseExtractedTopics(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            log.warn("Could not parse extracted topics: {}", e.getMessage());
            return List.of();
        }
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private SyllabusResponse mapToResponse(Syllabus s) {
        List<Map<String, Object>> units = List.of();
        if (s.getExtractedTopics() != null) {
            units = parseExtractedTopics(s.getExtractedTopics());
        }
        return SyllabusResponse.builder()
                .id(s.getId())
                .title(s.getTitle())
                .university(s.getUniversity())
                .sourceType(s.getSourceType())
                .status(s.getStatus())
                .errorMessage(s.getErrorMessage())
                .extractedUnits(units)
                .createdAt(s.getCreatedAt())
                .build();
    }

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

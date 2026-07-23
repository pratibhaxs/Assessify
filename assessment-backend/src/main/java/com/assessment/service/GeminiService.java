package com.assessment.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Base64;

@Service
@Slf4j
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(30))
            .build();

    // ── Text-only generation ──────────────────────────────────────────────────

    public String generateText(String prompt) {
        String body = buildTextRequest(prompt);
        return callGemini(body);
    }

    // ── Generation with image (for syllabus image upload) ────────────────────

    public String generateWithImage(String prompt, byte[] imageBytes, String mimeType) {
        String base64 = Base64.getEncoder().encodeToString(imageBytes);
        String body = """
            {
              "contents": [{
                "parts": [
                  {"text": "%s"},
                  {"inline_data": {"mime_type": "%s", "data": "%s"}}
                ]
              }],
              "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 4096
              }
            }
            """.formatted(escapeJson(prompt), mimeType, base64);
        return callGemini(body);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private String buildTextRequest(String prompt) {
        return """
            {
              "contents": [{
                "parts": [{"text": "%s"}]
              }],
              "generationConfig": {
                "temperature": 0.4,
                "maxOutputTokens": 4096
              }
            }
            """.formatted(escapeJson(prompt));
    }

    private String callGemini(String requestBody) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl + "?key=" + apiKey))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .timeout(Duration.ofSeconds(60))
                    .build();

            HttpResponse<String> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.error("Gemini API error {}: {}", response.statusCode(), response.body());
                throw new RuntimeException("Gemini API error: " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            String text   = root
                    .path("candidates").get(0)
                    .path("content")
                    .path("parts").get(0)
                    .path("text")
                    .asText();

            return cleanJsonResponse(text);

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            log.error("Gemini call failed", e);
            throw new RuntimeException("AI service unavailable: " + e.getMessage());
        }
    }

    // Strip markdown code fences that Gemini sometimes adds
    public String cleanJsonResponse(String text) {
        if (text == null) return "{}";
        text = text.trim();
        if (text.startsWith("```json")) text = text.substring(7);
        else if (text.startsWith("```"))    text = text.substring(3);
        if (text.endsWith("```"))           text = text.substring(0, text.length() - 3);
        return text.trim();
    }

    private String escapeJson(String text) {
        if (text == null) return "";
        return text
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}

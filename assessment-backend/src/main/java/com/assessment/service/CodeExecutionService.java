package com.assessment.service;

import com.assessment.dto.request.CodeExecutionRequest;
import com.assessment.dto.response.CodeExecutionResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Map;

@Service @Slf4j
public class CodeExecutionService {

    private static final String PISTON_URL = "https://emkc.org/api/v2/piston/execute";
    private static final Map<String, String> VERSIONS = Map.of(
        "python","3.10.0","java","15.0.2","javascript","18.15.0",
        "cpp","10.2.0","c","10.2.0","go","1.16.2"
    );
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15)).build();

    public CodeExecutionResponse execute(CodeExecutionRequest request) {
        try {
            String lang    = request.getLanguage().toLowerCase().trim();
            String version = VERSIONS.getOrDefault(lang, "*");
            String body    = objectMapper.writeValueAsString(Map.of(
                "language", lang, "version", version,
                "files", new Object[]{Map.of("content", request.getCode())},
                "stdin", request.getStdin() != null ? request.getStdin() : "",
                "run_timeout", 5000
            ));
            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create(PISTON_URL))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .timeout(Duration.ofSeconds(20)).build();

            HttpResponse<String> resp = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                return CodeExecutionResponse.builder().success(false)
                        .error("Execution service error: " + resp.statusCode()).language(lang).build();
            }
            JsonNode root = objectMapper.readTree(resp.body());
            JsonNode run  = root.path("run");
            return CodeExecutionResponse.builder()
                    .stdout(run.path("stdout").asText("").trim())
                    .stderr(run.path("stderr").asText("").trim())
                    .exitCode(run.path("code").asInt(0))
                    .language(lang)
                    .success(run.path("code").asInt(0) == 0 && run.path("stderr").asText("").isEmpty())
                    .build();
        } catch (Exception e) {
            log.error("Code execution failed: {}", e.getMessage());
            return CodeExecutionResponse.builder().success(false)
                    .error("Execution service unavailable.").language(request.getLanguage()).build();
        }
    }
}

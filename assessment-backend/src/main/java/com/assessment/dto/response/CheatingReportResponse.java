package com.assessment.dto.response;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
@Data @Builder
public class CheatingReportResponse {
    private UUID   testId;
    private int    tabSwitches;
    private int    fullscreenExits;
    private int    pasteAttempts;
    private int    copyAttempts;
    private int    totalViolations;
    private String riskLevel;
    private String riskColor;
    private String summary;
    private List<Map<String, String>> violations;
    private LocalDateTime createdAt;
}

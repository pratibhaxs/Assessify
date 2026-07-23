package com.assessment.dto.response;

import com.assessment.enums.SyllabusSourceType;
import com.assessment.enums.SyllabusStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class SyllabusResponse {
    private UUID id;
    private String title;
    private String university;
    private SyllabusSourceType sourceType;
    private SyllabusStatus status;
    private String errorMessage;
    private List<Map<String, Object>> extractedUnits; // parsed topic tree
    private LocalDateTime createdAt;
}

package com.assessment.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class RoadmapResponse {
    private List<RoadmapStep> steps;
    private String summary;
    private int weakTopicsCount;
    private int mediumTopicsCount;
    private int strongTopicsCount;
    private boolean generated; // false = fallback used

    @Data
    @Builder
    public static class RoadmapStep {
        private int step;
        private String topic;
        private String reason;
        private String estimatedTime;
        private String priority;      // HIGH | MEDIUM | LOW
        private List<String> resources;
    }
}

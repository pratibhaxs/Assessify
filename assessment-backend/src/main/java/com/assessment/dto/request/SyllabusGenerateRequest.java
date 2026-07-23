package com.assessment.dto.request;

import com.assessment.enums.Difficulty;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class SyllabusGenerateRequest {
    private Difficulty difficulty = Difficulty.INTERMEDIATE;
    private int questionsPerTopic = 3;
    private List<String> selectedTopics = new ArrayList<>(); // empty = all topics
}

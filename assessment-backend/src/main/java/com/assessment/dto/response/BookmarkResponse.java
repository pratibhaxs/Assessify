package com.assessment.dto.response;

import com.assessment.enums.Difficulty;
import com.assessment.enums.QuestionType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class BookmarkResponse {

    private UUID bookmarkId;
    private UUID questionId;
    private String questionBody;
    private QuestionType questionType;
    private Difficulty difficulty;
    private String topicName;
    private String subjectName;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String correctOption;
    private String explanation;
    private String note;
    private LocalDateTime createdAt;
}

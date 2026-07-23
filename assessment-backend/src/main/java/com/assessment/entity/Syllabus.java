package com.assessment.entity;

import com.assessment.enums.SyllabusSourceType;
import com.assessment.enums.SyllabusStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "syllabi")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Syllabus {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false)
    private SyllabusSourceType sourceType;

    // Raw extracted text (from PDF, image, or pasted)
    @Column(name = "raw_content", columnDefinition = "TEXT")
    private String rawContent;

    // AI-extracted topic tree stored as JSON string
    @Column(name = "extracted_topics", columnDefinition = "TEXT")
    private String extractedTopics;

    private String title;
    private String university;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SyllabusStatus status = SyllabusStatus.PENDING;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}

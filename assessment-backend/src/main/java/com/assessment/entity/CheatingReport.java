package com.assessment.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "cheating_reports")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CheatingReport {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id", nullable = false, unique = true)
    private Test test;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "tab_switches")    @Builder.Default private int tabSwitches    = 0;
    @Column(name = "fullscreen_exits") @Builder.Default private int fullscreenExits = 0;
    @Column(name = "paste_attempts")  @Builder.Default private int pasteAttempts  = 0;
    @Column(name = "copy_attempts")   @Builder.Default private int copyAttempts   = 0;
    @Column(name = "total_violations") @Builder.Default private int totalViolations = 0;

    @Column(name = "violations_log", columnDefinition = "TEXT")
    private String violationsLog;

    @Column(name = "risk_level")
    private String riskLevel;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}

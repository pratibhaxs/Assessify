package com.assessment.dto.response;

import com.assessment.enums.Role;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class AuthResponse {
    private String token;
    private UUID userId;
    private String name;
    private String email;
    private Role role;
    private String university;
}

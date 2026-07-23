package com.assessment.controller;

import com.assessment.dto.response.AnalyticsResponse;
import com.assessment.dto.response.ApiResponse;
import com.assessment.entity.User;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.TestRepository;
import com.assessment.repository.UserRepository;
import com.assessment.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@Slf4j
public class AnalyticsController {

    private final AnalyticsService  analyticsService;
    private final TestRepository    testRepository;
    private final UserRepository    userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<AnalyticsResponse>> getAnalytics(
            @AuthenticationPrincipal UserDetails userDetails) {
        AnalyticsResponse data = analyticsService.getAnalytics(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Analytics fetched", data));
    }

    @GetMapping("/activity")
    public ResponseEntity<ApiResponse<Object>> getActivity(
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Object[]> rows = testRepository.findActivityByUserId(user.getId());

        // Build date -> count map
        Map<String, Integer> activityMap = new LinkedHashMap<>();
        for (Object[] row : rows) {
            activityMap.put(row[0].toString(), ((Number) row[1]).intValue());
        }

        // Calculate streaks
        int currentStreak = 0;
        int bestStreak    = 0;
        int streak        = 0;
        LocalDate today   = LocalDate.now();

        for (int i = 0; i < 365; i++) {
            String date = today.minusDays(i).toString();
            if (activityMap.containsKey(date) && activityMap.get(date) > 0) {
                streak++;
                bestStreak = Math.max(bestStreak, streak);
                if (i == 0 || currentStreak == i) currentStreak = streak;
            } else {
                if (i < currentStreak) currentStreak = streak;
                streak = 0;
            }
        }

        int totalTests = activityMap.values().stream().mapToInt(Integer::intValue).sum();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("activityMap",    activityMap);
        result.put("currentStreak",  currentStreak);
        result.put("bestStreak",     bestStreak);
        result.put("totalActiveDays", activityMap.size());
        result.put("totalTests",     totalTests);

        return ResponseEntity.ok(ApiResponse.success("Activity fetched", result));
    }
}

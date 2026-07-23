package com.assessment.controller;

import com.assessment.dto.request.BookmarkRequest;
import com.assessment.dto.response.ApiResponse;
import com.assessment.dto.response.BookmarkResponse;
import com.assessment.service.BookmarkService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookmarks")
@RequiredArgsConstructor
public class BookmarkController {

    private final BookmarkService bookmarkService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<BookmarkResponse>>> getBookmarks(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.success("Bookmarks fetched",
                bookmarkService.getBookmarks(userDetails.getUsername())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BookmarkResponse>> addBookmark(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BookmarkRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Bookmarked",
                bookmarkService.addBookmark(userDetails.getUsername(), request)));
    }

    @DeleteMapping("/{questionId}")
    public ResponseEntity<ApiResponse<Void>> removeBookmark(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID questionId) {
        bookmarkService.removeBookmark(userDetails.getUsername(), questionId);
        return ResponseEntity.ok(ApiResponse.success("Bookmark removed", null));
    }

    @GetMapping("/check/{questionId}")
    public ResponseEntity<ApiResponse<Boolean>> checkBookmark(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID questionId) {
        boolean result = bookmarkService.isBookmarked(userDetails.getUsername(), questionId);
        return ResponseEntity.ok(ApiResponse.success("Checked", result));
    }
}

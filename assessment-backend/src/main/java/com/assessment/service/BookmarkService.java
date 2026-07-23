package com.assessment.service;

import com.assessment.dto.request.BookmarkRequest;
import com.assessment.dto.response.BookmarkResponse;
import com.assessment.entity.Bookmark;
import com.assessment.entity.Question;
import com.assessment.entity.User;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.BookmarkRepository;
import com.assessment.repository.QuestionRepository;
import com.assessment.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookmarkService {

    private final BookmarkRepository bookmarkRepository;
    private final UserRepository userRepository;
    private final QuestionRepository questionRepository;

    public List<BookmarkResponse> getBookmarks(String userEmail) {
        User user = findUser(userEmail);
        return bookmarkRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public BookmarkResponse addBookmark(String userEmail, BookmarkRequest request) {
        User user     = findUser(userEmail);
        Question q    = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));

        if (bookmarkRepository.existsByUserIdAndQuestionId(user.getId(), q.getId())) {
            throw new BadRequestException("Already bookmarked");
        }

        Bookmark bookmark = Bookmark.builder()
                .user(user)
                .question(q)
                .note(request.getNote())
                .build();

        return mapToResponse(bookmarkRepository.save(bookmark));
    }

    @Transactional
    public void removeBookmark(String userEmail, UUID questionId) {
        User user = findUser(userEmail);
        if (!bookmarkRepository.existsByUserIdAndQuestionId(user.getId(), questionId)) {
            throw new ResourceNotFoundException("Bookmark not found");
        }
        bookmarkRepository.deleteByUserIdAndQuestionId(user.getId(), questionId);
    }

    public boolean isBookmarked(String userEmail, UUID questionId) {
        User user = findUser(userEmail);
        return bookmarkRepository.existsByUserIdAndQuestionId(user.getId(), questionId);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private BookmarkResponse mapToResponse(Bookmark b) {
        Question q = b.getQuestion();
        return BookmarkResponse.builder()
                .bookmarkId(b.getId())
                .questionId(q.getId())
                .questionBody(q.getBody())
                .questionType(q.getQuestionType())
                .difficulty(q.getDifficulty())
                .topicName(q.getTopic().getName())
                .subjectName(q.getTopic().getSubject().getName())
                .optionA(q.getOptionA())
                .optionB(q.getOptionB())
                .optionC(q.getOptionC())
                .optionD(q.getOptionD())
                .correctOption(q.getCorrectOption())
                .explanation(q.getExplanation())
                .note(b.getNote())
                .createdAt(b.getCreatedAt())
                .build();
    }
}

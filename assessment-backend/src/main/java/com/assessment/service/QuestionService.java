package com.assessment.service;

import com.assessment.dto.request.QuestionRequest;
import com.assessment.entity.Question;
import com.assessment.entity.Topic;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.QuestionRepository;
import com.assessment.repository.TopicRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final TopicRepository topicRepository;

    public List<Question> getByTopicId(UUID topicId) {
        return questionRepository.findByTopicId(topicId);
    }

    public Question getById(UUID id) {
        return questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found: " + id));
    }

    public Question create(QuestionRequest request) {
        Topic topic = topicRepository.findById(request.getTopicId())
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found: " + request.getTopicId()));

        Question question = Question.builder()
                .body(request.getBody())
                .topic(topic)
                .difficulty(request.getDifficulty())
                .optionA(request.getOptionA())
                .optionB(request.getOptionB())
                .optionC(request.getOptionC())
                .optionD(request.getOptionD())
                .correctOption(request.getCorrectOption().toUpperCase())
                .explanation(request.getExplanation())
                .isAiGenerated(false)
                .build();

        return questionRepository.save(question);
    }

    public Question update(UUID id, QuestionRequest request) {
        Question question = getById(id);
        Topic topic = topicRepository.findById(request.getTopicId())
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found: " + request.getTopicId()));

        question.setBody(request.getBody());
        question.setTopic(topic);
        question.setDifficulty(request.getDifficulty());
        question.setOptionA(request.getOptionA());
        question.setOptionB(request.getOptionB());
        question.setOptionC(request.getOptionC());
        question.setOptionD(request.getOptionD());
        question.setCorrectOption(request.getCorrectOption().toUpperCase());
        question.setExplanation(request.getExplanation());

        return questionRepository.save(question);
    }

    public void delete(UUID id) {
        Question question = getById(id);
        questionRepository.delete(question);
    }

    public long countByTopic(UUID topicId) {
        return questionRepository.countByTopicId(topicId);
    }
}

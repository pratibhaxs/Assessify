package com.assessment.service;

import com.assessment.dto.request.TopicRequest;
import com.assessment.entity.Subject;
import com.assessment.entity.Topic;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.SubjectRepository;
import com.assessment.repository.TopicRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TopicService {

    private final TopicRepository topicRepository;
    private final SubjectRepository subjectRepository;

    public List<Topic> getBySubjectId(UUID subjectId) {
        if (!subjectRepository.existsById(subjectId)) {
            throw new ResourceNotFoundException("Subject not found: " + subjectId);
        }
        return topicRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId);
    }

    public Topic getById(UUID id) {
        return topicRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found: " + id));
    }

    public Topic create(TopicRequest request) {
        Subject subject = subjectRepository.findById(request.getSubjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found: " + request.getSubjectId()));

        if (topicRepository.existsByNameAndSubjectId(request.getName(), request.getSubjectId())) {
            throw new BadRequestException("Topic already exists in this subject: " + request.getName());
        }

        Topic topic = Topic.builder()
                .name(request.getName())
                .description(request.getDescription())
                .subject(subject)
                .orderIndex(request.getOrderIndex())
                .build();

        return topicRepository.save(topic);
    }

    public Topic update(UUID id, TopicRequest request) {
        Topic topic = getById(id);
        topic.setName(request.getName());
        topic.setDescription(request.getDescription());
        topic.setOrderIndex(request.getOrderIndex());
        return topicRepository.save(topic);
    }

    public void delete(UUID id) {
        Topic topic = getById(id);
        topicRepository.delete(topic);
    }
}

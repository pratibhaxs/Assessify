package com.assessment.service;

import com.assessment.dto.request.SubjectRequest;
import com.assessment.entity.Subject;
import com.assessment.exception.BadRequestException;
import com.assessment.exception.ResourceNotFoundException;
import com.assessment.repository.SubjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SubjectService {

    private final SubjectRepository subjectRepository;

    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    public Subject getById(UUID id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found: " + id));
    }

    public Subject create(SubjectRequest request) {
        if (subjectRepository.existsByName(request.getName())) {
            throw new BadRequestException("Subject already exists: " + request.getName());
        }
        Subject subject = Subject.builder()
                .name(request.getName())
                .code(request.getCode())
                .description(request.getDescription())
                .build();
        return subjectRepository.save(subject);
    }

    public Subject update(UUID id, SubjectRequest request) {
        Subject subject = getById(id);
        subject.setName(request.getName());
        subject.setCode(request.getCode());
        subject.setDescription(request.getDescription());
        return subjectRepository.save(subject);
    }

    public void delete(UUID id) {
        Subject subject = getById(id);
        subjectRepository.delete(subject);
    }
}

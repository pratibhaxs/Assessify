import api from './axios'

export const subjectApi = {
  getAll:        ()         => api.get('/subjects'),
  getById:       (id)       => api.get(`/subjects/${id}`),
  getTopics:     (id)       => api.get(`/subjects/${id}/topics`),
}

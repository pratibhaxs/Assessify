import api from './axios'

export const aiApi = {
  generateQuestions: (data) => api.post('/ai/generate-questions', data),
  explainAnswer:     (data) => api.post('/ai/explain', data),
  getRoadmap:        ()     => api.get('/ai/roadmap'),
}

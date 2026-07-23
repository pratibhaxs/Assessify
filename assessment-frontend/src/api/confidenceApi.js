import api from './axios'

export const confidenceApi = {
  getForSubject: (subjectId) => api.get(`/confidence/subject/${subjectId}`),
  getWeakTopics: ()          => api.get('/confidence/weak-topics'),
}

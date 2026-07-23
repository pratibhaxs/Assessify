import api from './axios'

export const adminApi = {
  // Subjects
  createSubject: (data)     => api.post('/admin/subjects', data),
  updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id)       => api.delete(`/admin/subjects/${id}`),

  // Topics
  createTopic:   (data)     => api.post('/admin/topics', data),
  updateTopic:   (id, data) => api.put(`/admin/topics/${id}`, data),
  deleteTopic:   (id)       => api.delete(`/admin/topics/${id}`),

  // Questions
  getQuestions:    (topicId) => api.get(`/admin/questions?topicId=${topicId}`),
  createQuestion:  (data)    => api.post('/admin/questions', data),
  updateQuestion:  (id, data)=> api.put(`/admin/questions/${id}`, data),
  deleteQuestion:  (id)      => api.delete(`/admin/questions/${id}`),
}

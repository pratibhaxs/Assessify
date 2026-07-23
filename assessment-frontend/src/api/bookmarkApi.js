import api from './axios'
export const bookmarkApi = {
  getAll:   ()             => api.get('/bookmarks'),
  add:      (data)         => api.post('/bookmarks', data),
  remove:   (questionId)   => api.delete(`/bookmarks/${questionId}`),
  check:    (questionId)   => api.get(`/bookmarks/check/${questionId}`),
}

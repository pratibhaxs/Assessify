import api from './axios'

export const assessmentApi = {
  startTest:  (data)           => api.post('/tests/start', data),
  submitTest: (testId, data)   => api.post(`/tests/${testId}/submit`, data),
  getResult:  (testId)         => api.get(`/tests/${testId}/result`),
  getHistory: ()               => api.get('/tests/history'),
}

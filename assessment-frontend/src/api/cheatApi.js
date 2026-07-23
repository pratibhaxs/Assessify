import api from './axios'
export const cheatApi = {
  submitReport: (testId, data) => api.post(`/tests/${testId}/report`, data),
  getReport:    (testId)       => api.get(`/tests/${testId}/report`),
}

import api from './axios'
export const analyticsApi = {
  get:         () => api.get('/analytics'),
  getActivity: () => api.get('/analytics/activity'),
}

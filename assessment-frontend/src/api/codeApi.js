import api from './axios'
export const codeApi = {
  execute: (data) => api.post('/code/execute', data),
}

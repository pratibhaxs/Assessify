import api from './axios'

export const syllabusApi = {
  uploadPdf:    (formData)           => api.post('/syllabus/upload/pdf',   formData,
                                          { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadImage:  (formData)           => api.post('/syllabus/upload/image', formData,
                                          { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadText:   (text, title, uni)   => api.post('/syllabus/upload/text',  null,
                                          { params: { text, title, university: uni } }),
  getMySyllabi: ()                   => api.get('/syllabus'),
  generateTest: (syllabusId, data)   => api.post(`/syllabus/${syllabusId}/generate`, data),
}

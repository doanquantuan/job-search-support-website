import { apiClient } from '@/lib/apiClient';

export const recommendationService = {
  getMyResumes: async () => {
    const response = await apiClient.get('/job-seekers/cvs');
    return response.data?.data || response.data || [];
  },
  analyzeCompatibility: async ({ resumeId, jobId, jobPost }) => {
    const response = await apiClient.post('/recommendations/analyze', { resumeId, jobId, jobPost });
    return response.data?.data || response.data;
  },
};

export default recommendationService;

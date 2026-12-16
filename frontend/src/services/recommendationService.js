import { apiClient } from '@/lib/apiClient';
import { cvService } from '@/features/profile/services/cv.service';

const preferenceKey = (userId) => `jobloria:recommend-cv:${userId}`;

export const getRecommendationCv = (userId) => {
  if (!userId) return "";
  try {
    return localStorage.getItem(preferenceKey(userId)) || "";
  } catch {
    return "";
  }
};

export const setRecommendationCv = (userId, cvId) => {
  if (cvId) localStorage.setItem(preferenceKey(userId), cvId);
  else localStorage.removeItem(preferenceKey(userId));
};

const cardJob = (job) => {
  const format = (value) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(Number(value) / 1_000_000);
  const { salaryMin, salaryMax, salaryType } = job;
  let salary = "Thỏa thuận";
  if (salaryType === "RANGE") {
    if (salaryMin && salaryMax) salary = `${format(salaryMin)} – ${format(salaryMax)} triệu`;
    else if (salaryMin) salary = `Từ ${format(salaryMin)} triệu`;
    else if (salaryMax) salary = `Đến ${format(salaryMax)} triệu`;
  }
  return { ...job, salary };
};

export const recommendationService = {
  getMyResumes: cvService.getCvs,
  matchJobs: async ({ source, cvId, text, signal, expanded }) => {
    const response = await apiClient.post('/recommendations/match', { source, cvId: cvId || undefined, text, expanded }, {
      signal, timeout: 60000,
    });
    return response.data.data.jobs.map(cardJob);
  },
  matchUploadedCv: async ({ file, signal }) => {
    const response = await apiClient.post('/recommendations/upload', file, {
      headers: { 'Content-Type': 'application/pdf' }, signal, timeout: 60000,
    });
    return response.data.data.jobs.map(cardJob);
  },
  analyzeCompatibility: async ({ resumeId, jobId, jobPost }) => {
    const response = await apiClient.post('/recommendations/analyze', { resumeId, jobId, jobPost });
    return response.data?.data || response.data;
  },
};

export default recommendationService;

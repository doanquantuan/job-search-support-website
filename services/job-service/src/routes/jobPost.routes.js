import express from 'express';
import jobPostController from '../controllers/jobPost.controller.js';
import { authenticate, authorize } from '#shared/middlewares/auth.middleware.js';
import { authenticateInternalService } from '#shared/middlewares/internal-auth.middleware.js';
import {
  validateJobIdParam,
  validateSearchJobsQuery,
  validateCreateJobPost,
  validateUpdateJobPost,
  validateUpdateJobStatus,
} from '../middlewares/validate.middleware.js';

const router = express.Router();

router.get('/', validateSearchJobsQuery, jobPostController.getJobPosts);
router.get('/search', validateSearchJobsQuery, jobPostController.searchJobs);
router.get('/autocomplete', jobPostController.autocomplete);
router.get('/my-jobs', authenticate, authorize('RECRUITER'), jobPostController.getMyJobs);
router.get('/my-jobs/metrics', authenticate, authorize('RECRUITER'), jobPostController.getRecruiterJobMetrics);
router.get('/internal/company-counts', authenticateInternalService, jobPostController.getCompanyJobCountsInternal);
router.get('/internal/company/:companyId/count', authenticateInternalService, jobPostController.getSingleCompanyJobCountInternal);
router.get('/internal/recommendation-index', authenticateInternalService, jobPostController.getRecommendationJobs);
router.get('/:jobId', validateJobIdParam, jobPostController.getJobPostById);
router.post('/', authenticate, authorize('RECRUITER'), validateCreateJobPost, jobPostController.createJobPost);
router.patch('/:jobId', authenticate, authorize('RECRUITER'), validateJobIdParam, validateUpdateJobPost, jobPostController.updateJobPost);
router.delete('/:jobId', authenticate, authorize('RECRUITER', 'ADMIN'), validateJobIdParam, jobPostController.deleteJobPost);
router.patch('/:jobId/status', authenticate, authorize('RECRUITER', 'ADMIN'), validateJobIdParam, validateUpdateJobStatus, jobPostController.updateJobPostStatus);

export default router;


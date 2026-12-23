import express from 'express';
import applicationController from '../controllers/application.controller.js';
import analyticsController from '../controllers/analytics.controller.js';
import { authenticate, authorize } from '#shared/middlewares/auth.middleware.js';
import { requireInternalService } from '#shared/middlewares/internal-service.middleware.js';
import { validateUuidParams } from '#shared/middlewares/validate.middleware.js';

const router = express.Router();

// -------------------------------------------------------------
// Tuyến nội bộ dùng khóa xác thực giữa các service.
// -------------------------------------------------------------
router.get(
  '/internal/check/:jobId/:jobSeekerId',
  requireInternalService,
  validateUuidParams('jobId', 'jobSeekerId'),
  applicationController.checkAppliedStatusInternal,
);

// Toàn bộ các tuyến ứng tuyển người dùng yêu cầu xác thực JWT
router.use(authenticate);

// -------------------------------------------------------------
// Tuyến dành cho Job Seeker
// -------------------------------------------------------------
router.post(
  '/apply',
  authorize('JOB_SEEKER'),
  applicationController.applyJob,
);

router.get(
  '/me',
  authorize('JOB_SEEKER'),
  applicationController.getMyApplications,
);

router.get(
  '/check/:jobId',
  authorize('JOB_SEEKER'),
  validateUuidParams('jobId'),
  applicationController.checkAppliedStatus,
);

router.patch(
  '/:id/withdraw',
  authorize('JOB_SEEKER'),
  validateUuidParams('id'),
  applicationController.withdrawApplication,
);

router.post(
  '/:id/remind',
  authorize('JOB_SEEKER'),
  validateUuidParams('id'),
  applicationController.remindRecruiter,
);

// -------------------------------------------------------------
// Tuyến dành cho Recruiter
// -------------------------------------------------------------
router.get(
  '/recruiter/analytics',
  authorize('RECRUITER', 'ADMIN'),
  analyticsController.getRecruiterAnalytics,
);

router.get(
  '/recruiter/all',
  authorize('RECRUITER', 'ADMIN'),
  applicationController.getAllRecruiterApplications,
);

router.get(
  '/jobs/:jobId',
  authorize('RECRUITER', 'ADMIN'),
  validateUuidParams('jobId'),
  applicationController.getJobApplications,
);

router.patch(
  '/:id/status',
  authorize('RECRUITER', 'ADMIN'),
  validateUuidParams('id'),
  applicationController.updateApplicationStatus,
);

// -------------------------------------------------------------
// Tuyến chung: Xem chi tiết 1 đơn ứng tuyển (kiểm tra quyền nội bộ service)
// -------------------------------------------------------------
router.get(
  '/:id',
  authorize('JOB_SEEKER', 'RECRUITER', 'ADMIN'),
  validateUuidParams('id'),
  applicationController.getApplicationDetail,
);

export default router;

import express from 'express';
import { mountProfileEntryRoutes } from './profile-entry.routes.js';
import profileController from '../../controllers/profile.controller.js';
import cvController from '../../controllers/cv.controller.js';
import careerPreferenceController from '../../controllers/careerPreference.controller.js';
import skillController from '../../controllers/skill.controller.js';
import { authenticate, authorize } from '#shared/middlewares/auth.middleware.js';
import {
  validateProfile,
  validateCareerPreference,
  validateSkills,
  validateCvIdParam,
} from '../../middlewares/validate.middleware.js';
import { uploadSingleImage, uploadSingleCv } from '../../middlewares/upload.middleware.js';

const router = express.Router();

router.get('/me', authenticate, authorize('JOB_SEEKER'), profileController.getInfo);
router.put('/me', authenticate, authorize('JOB_SEEKER'), validateProfile, profileController.updateInfo);
router.post('/me/avatar', authenticate, authorize('JOB_SEEKER'), uploadSingleImage('image'), profileController.uploadAvatar);
router.delete('/me/avatar', authenticate, authorize('JOB_SEEKER'), profileController.deleteAvatar);

// CV Management
router.get('/me/cvs', authenticate, authorize('JOB_SEEKER'), cvController.getMyCvs);
router.get('/me/recommendation-context', authenticate, authorize('JOB_SEEKER'), cvController.getRecommendationContext);
router.get('/me/cvs/:cvId/content', authenticate, authorize('JOB_SEEKER'), validateCvIdParam, cvController.downloadOwnedCv);
router.post('/me/cvs', authenticate, authorize('JOB_SEEKER'), uploadSingleCv('cv'), cvController.uploadCv);
router.put('/me/cvs/:cvId', authenticate, authorize('JOB_SEEKER'), validateCvIdParam, cvController.updateCv);
router.delete('/me/cvs/:cvId', authenticate, authorize('JOB_SEEKER'), validateCvIdParam, cvController.deleteCv);

mountProfileEntryRoutes(router);

// Career Preference
router.get('/me/profile/career-preference', authenticate, authorize('JOB_SEEKER'), careerPreferenceController.getCareerPreference);
router.put('/me/profile/career-preference', authenticate, authorize('JOB_SEEKER'), validateCareerPreference, careerPreferenceController.updateCareerPreference);
router.post('/me/profile/career-preference', authenticate, authorize('JOB_SEEKER'), validateCareerPreference, careerPreferenceController.createCareerPreference);

// Skill
router.get('/me/profile/skills', authenticate, authorize('JOB_SEEKER'), skillController.getSkills);
router.put('/me/profile/skills', authenticate, authorize('JOB_SEEKER'), validateSkills, skillController.updateSkills);

// Internal matching endpoint for job alerts (no auth required for internal service-to-service call)
router.get('/internal/match-candidates', skillController.matchCandidates);

export default router;

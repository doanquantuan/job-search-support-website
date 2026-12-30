import cvService from '../services/cv.service.js';
import { pipeline } from 'node:stream/promises';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import prisma from '../config/prisma.js';
import { s3Client, bucketName } from '../config/r2.config.js';
import fileService from '../services/file.service.js';
import { successResponse } from '#shared/utils/response.util.js';
import { NotFoundError } from '#shared/utils/errors.util.js';

class CvController {
  async getRecommendationContext(req, res, next) {
    try {
      const userId = req.user.id;
      const profile = await prisma.jobSeeker.findUnique({
        where: { userId },
        select: {
          cvs: { select: { cvId: true, title: true, updatedAt: true }, orderBy: { createdAt: 'desc' } },
          profile: {
            select: {
              skills: {
                select: { skill: { select: { skillName: true } } },
                orderBy: { skill: { skillName: 'asc' } },
              },
              experiences: {
                select: { position: true, startDate: true, endDate: true, description: true },
                orderBy: { startDate: 'desc' },
                take: 10,
              },
              projects: {
                select: { projectName: true, position: true, description: true },
                orderBy: { startDate: 'desc' },
                take: 10,
              },
              educations: { select: { major: true, description: true }, orderBy: { startDate: 'desc' }, take: 10 },
              careerPreferences: {
                select: { careerGoal: true, preferredLocation: true },
              },
            },
          },
        },
      });
      res.setHeader('Cache-Control', 'no-store');
      return successResponse(res, 'Dữ liệu gợi ý việc làm', { userId, profile: profile?.profile, cvs: profile?.cvs || [] });
    } catch (error) {
      next(error);
    }
  }

  async downloadOwnedCv(req, res, next) {
    try {
      const cv = await prisma.cV.findFirst({
        where: { cvId: req.params.cvId, userId: req.user.id },
        select: { fileUrl: true },
      });
      if (!cv?.fileUrl) throw new NotFoundError('Không tìm thấy tệp CV');
      const key = fileService.extractKey(cv.fileUrl);
      if (!key || !/^(?:documents\/)?cvs\//.test(key)) {
        throw new NotFoundError('Tệp CV chưa có trong kho lưu trữ. Vui lòng tải lại CV.');
      }
      const file = await s3Client.send(new GetObjectCommand({ Bucket: bucketName, Key: key }));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', file.ContentType || 'application/octet-stream');
      if (file.ContentLength != null) res.setHeader('Content-Length', file.ContentLength);
      await pipeline(file.Body, res);
    } catch (error) {
      if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
        return next(new NotFoundError('Không tìm thấy tệp CV'));
      }
      next(error);
    }
  }

  async uploadCv(req, res, next) {
    try {
      const { id, role } = req.user;
      const file = req.file;
      const { name, title } = req.body;

      const newCv = await cvService.uploadCv({
        userId: id,
        role,
        file,
        title: title || name,
      });
      return successResponse(res, 'Tải lên CV thành công', newCv, 201);
    } catch (error) {
      next(error);
    }
  }

  async getMyCvs(req, res, next) {
    try {
      const { id, role } = req.user;
      const cvs = await cvService.getMyCvs({ userId: id, role });
      return successResponse(res, 'Lấy danh sách CV thành công', cvs);
    } catch (error) {
      next(error);
    }
  }

  async updateCv(req, res, next) {
    try {
      const { id, role } = req.user;
      const { cvId } = req.params;
      const { name, title } = req.body;

      const updatedCv = await cvService.updateCv({
        userId: id,
        role,
        cvId,
        data: { title: title || name },
      });
      return successResponse(res, 'Cập nhật CV thành công', updatedCv);
    } catch (error) {
      next(error);
    }
  }

  async deleteCv(req, res, next) {
    try {
      const { id, role } = req.user;
      const { cvId } = req.params;

      const result = await cvService.deleteCv({ userId: id, role, cvId });
      return successResponse(res, result.message, { cvId: result.cvId });
    } catch (error) {
      next(error);
    }
  }
}

export default new CvController();

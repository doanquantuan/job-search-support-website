import profileRepository from '../repositories/profile.repository.js';
import jobSeekerRepository from '../repositories/jobSeeker.repository.js';
import fileService from './file.service.js';
import fs from 'fs';
import {
  BadRequestError,
  NotFoundError,
} from '#shared/utils/errors.util.js';

class ProfileService {
  async getInfo({ userId, role }) {
    if (role === 'JOB_SEEKER') {
      const profile = await profileRepository.getInfo({ userId });
      if (!profile) {
        return null;
      }

      return {
        id: profile.userId,
        fullName: profile.fullName,
        avatar: fileService.normalizeUrl(profile.avatar),
        contactEmail: profile.contactEmail,
        phone: profile.phone,
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        address: profile.address,
        githubUrl: profile.githubUrl,
      };
    }

    throw new BadRequestError('Role không hợp lệ');
  }

  async updateInfo({ userId, role, data }) {
    if (role === 'JOB_SEEKER') {
      const profile = await profileRepository.getInfo({ userId });
      if (!profile) {
        throw new NotFoundError('Profile không tồn tại');
      }
      return await profileRepository.updateInfo({ userId, data });
    }

    throw new BadRequestError('Role không hợp lệ');
  }

  async uploadAvatar({ userId, role, file }) {
    if (!file || !file.path) {
      throw new BadRequestError('Vui lòng chọn file ảnh để tải lên');
    }

    if (!['JOB_SEEKER', 'RECRUITER', 'ADMIN'].includes(role)) {
      throw new BadRequestError('Role không hợp lệ');
    }

    const currentProfile = await profileRepository.getInfo({ userId });
    if (!currentProfile) {
      throw new NotFoundError('Profile không tồn tại');
    }

    const oldAvatar = currentProfile.avatar || null;

    try {

      const processedImage = await fileService.processAvatarImage(file.path, {
        width: 400,
        height: 400,
        quality: 80,
      });

      const uploadResult = await fileService.uploadProcessedImage(
        processedImage.buffer,
        processedImage.extension,
        processedImage.mimetype,
        'avatars'
      );

      const newAvatarUrl = uploadResult.url;

      await profileRepository.updateInfo({
        userId,
        data: { avatar: newAvatarUrl },
      });

      if (oldAvatar && oldAvatar !== newAvatarUrl) {
        fileService.deleteFile(oldAvatar).catch((err) => {
          console.warn(`[ProfileService] Lỗi khi xóa avatar cũ (${oldAvatar}):`, err.message);
        });
      }

      return {
        avatar: fileService.normalizeUrl(newAvatarUrl),
      };
    } finally {
      if (file.path && fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.warn(`[ProfileService] Lỗi khi dọn dẹp file tạm (${file.path}):`, err.message);
        }
      }
    }
  }

  async deleteAvatar({ userId, role }) {
    if (!['JOB_SEEKER', 'RECRUITER', 'ADMIN'].includes(role)) {
      throw new BadRequestError('Role không hợp lệ');
    }

    const currentProfile = await profileRepository.getInfo({ userId });
    if (!currentProfile) {
      throw new NotFoundError('Profile không tồn tại');
    }

    const oldAvatar = currentProfile.avatar;

    await profileRepository.updateInfo({
      userId,
      data: { avatar: null },
    });

    if (oldAvatar) {
      await fileService.deleteFile(oldAvatar);
    }

    return {
      message: 'Xóa avatar thành công',
    };
  }

  async updateJobSeekingStatus({ userId, role, jobSeekingStatus }) {
    if (role !== 'JOB_SEEKER') {
      throw new BadRequestError('Role không hợp lệ');
    }

    if (!['LOOKING', 'OPEN_TO_OFFER', 'NOT_LOOKING'].includes(jobSeekingStatus)) {
      throw new BadRequestError('Trạng thái tìm việc không hợp lệ');
    }

    const jobSeeker = await jobSeekerRepository.findByUserId(userId);
    if (!jobSeeker) {
      throw new NotFoundError('Hồ sơ ứng viên không tồn tại');
    }

    const updated = await jobSeekerRepository.updateStatus(userId, jobSeekingStatus);
    return {
      userId: updated.userId,
      jobSeekingStatus: updated.jobSeekingStatus,
    };
  }
}

export default new ProfileService();

import prisma from '../config/prisma.js';
import fileService from '../services/file.service.js';


class ProfileRepository {

  async findByUserId(userId) {
    let profile = await prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      try {
        await prisma.user.upsert({
          where: { id: userId },
          update: {},
          create: {
            id: userId,
            email: userId + '@placeholder.local',
            fullName: 'User',
            role: 'JOB_SEEKER',
            isVerified: true,
          },
        });

        await prisma.jobSeeker.upsert({
          where: { userId },
          update: {},
          create: {
            userId,
            jobSeekingStatus: 'LOOKING',
          },
        });

        profile = await prisma.profile.upsert({
          where: { userId },
          update: {},
          create: {
            userId,
          },
        });
      } catch (err) {
        console.warn('[user-service] Auto-create profile fallback:', err.message);
      }
    }

    return profile;
  }

  async getInfo({ userId }) {
    const rawUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        jobSeeker: {
          include: {
            profile: true,
          },
        },
      },
    });

    if (!rawUser) {
      return null;
    }

    const { jobSeeker, ...user } = rawUser;
    const profile = jobSeeker?.profile || null;
    const fallbackEmail =
      user.email && !user.email.endsWith('@placeholder.local') ? user.email : null;

    return {
      ...user,
      ...profile,
      userId: profile?.userId || user.id,
      contactEmail: profile?.contactEmail ?? fallbackEmail,
      jobSeekingStatus: jobSeeker?.jobSeekingStatus || 'LOOKING',
      jobSearchStatus: jobSeeker?.jobSeekingStatus || 'LOOKING',
      avatar: fileService.normalizeUrl(user.avatar),
    };
  }

  async updateInfo({ userId, data }) {
    const {
      fullName,
      avatar,
      contactEmail,
      phone,
      dateOfBirth,
      gender,
      address,
      githubUrl,
      jobSeekingStatus,
      jobSearchStatus,
    } = data;

    const nextSeekingStatus =
      jobSeekingStatus !== undefined ? jobSeekingStatus : jobSearchStatus;

    const dataUser = Object.fromEntries(
      Object.entries({ fullName, avatar })
        .filter(([, value]) => value !== undefined)
    );

    const dataProfile = Object.fromEntries(
      Object.entries({
        contactEmail,
        phone,
        dateOfBirth,
        gender,
        address,
        githubUrl,
      }).filter(([, value]) => value !== undefined)
    );

    await prisma.$transaction(async (tx) => {
      if (Object.keys(dataUser).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: dataUser,
        });
      }

      if (nextSeekingStatus !== undefined || Object.keys(dataProfile).length > 0) {
        await tx.jobSeeker.upsert({
          where: { userId },
          create: {
            userId,
            jobSeekingStatus: nextSeekingStatus || 'LOOKING',
          },
          update: nextSeekingStatus !== undefined
            ? { jobSeekingStatus: nextSeekingStatus }
            : {},
        });
      }

      if (Object.keys(dataProfile).length > 0) {
        await tx.profile.upsert({
          where: { userId },
          create: {
            userId,
            ...dataProfile,
          },
          update: dataProfile,
        });
      }
    });

    return this.getInfo({ userId });
  }

  async create(data) {
    return prisma.profile.create({
      data,
    });
  }

  async update(userId, data) {
    return prisma.profile.update({
      where: { userId },
      data,
    });
  }

  async upsert(userId, createData, updateData) {
    return prisma.profile.upsert({
      where: { userId },
      create: { userId, ...createData },
      update: updateData,
    });
  }

  async delete(userId) {
    return prisma.profile.delete({
      where: { userId },
    });
  }
}

export default new ProfileRepository();

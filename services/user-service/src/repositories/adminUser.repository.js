import prisma from '../config/prisma.js';

class AdminUserRepository {

  async findAllUsers({ page = 1, limit = 10, search = '', role, status }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const where = {};

    if (search && search.trim()) {
      const trimmed = search.trim();
      where.OR = [
        { fullName: { contains: trimmed, mode: 'insensitive' } },
        { email: { contains: trimmed, mode: 'insensitive' } },
      ];
    }

    if (role && role !== 'ALL' && ['JOB_SEEKER', 'RECRUITER'].includes(role)) {
      where.role = role;
    } else {

      where.role = { in: ['JOB_SEEKER', 'RECRUITER'] };
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    const [total, data] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          avatar: true,
          role: true,
          status: true,
          isVerified: true,
          blockReason: true,
          blockedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return {
      data,
      pagination: {
        totalItems: total,
        totalPages: Math.ceil(total / limitNum) || 1,
        currentPage: pageNum,
        limit: limitNum,
        hasNextPage: pageNum * limitNum < total,
        hasPrevPage: pageNum > 1,
      },
    };
  }

  async findUserDetailById(id) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        jobSeeker: {
          include: {
            cvs: true,
            profile: {
              include: {
                educations: true,
                experiences: true,
                projects: true,
                certificates: true,
                awards: true,
                careerPreference: true,
                skills: {
                  include: {
                    skill: true,
                  },
                },
              },
            },
          },
        },
        recruiter: true,
        admin: true,
      },
    });
  }

  async updateUserStatus(id, { status, blockReason, blockedAt }) {
    return prisma.user.update({
      where: { id },
      data: {
        status,
        blockReason: blockReason || null,
        blockedAt: blockedAt || null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        blockReason: true,
        blockedAt: true,
        updatedAt: true,
      },
    });
  }

  async updateUserVerification(id, isVerified) {
    return prisma.user.update({
      where: { id },
      data: { isVerified },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isVerified: true,
        updatedAt: true,
      },
    });
  }

  async updateRecruiterVerification(userId, isVerified) {
    return prisma.recruiter.update({
      where: { userId },
      data: { isVerified },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
          },
        },
      },
    });
  }
}

export default new AdminUserRepository();

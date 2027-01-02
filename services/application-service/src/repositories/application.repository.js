import prisma from '../config/prisma.js';
import { parsePagination, formatPaginationResponse } from '#shared/utils/pagination.util.js';

const applicantDetails = {
  jobPost: true,
  candidate: true,
  statusHistories: { orderBy: { changedAt: 'desc' } },
};

function withJobSeeker(application) {
  if (!application) return application;
  const { candidate, ...details } = application;
  // Preserve the application response used by the recruiter and admin clients.
  return {
    ...details,
    jobSeeker: {
      userId: candidate.id,
      createdAt: candidate.createdAt,
      updatedAt: candidate.updatedAt,
      user: candidate,
    },
  };
}

class ApplicationRepository {
  // Tạo đơn ứng tuyển mới và tạo bản ghi lịch sử trạng thái ban đầu (APPLIED)
  async createApplication({
    jobSeekerId,
    jobId,
    cvId,
    cvUrl,
    cvTitle,
    coverLetter,
    jobTitle,
    recruiterId,
    companyId,
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.user.createMany({
        skipDuplicates: true,
        data: {
          id: jobSeekerId,
          email: `seeker_${jobSeekerId.slice(0, 8)}@placeholder.local`,
          role: 'JOB_SEEKER',
        },
      });

      await tx.jobPost.upsert({
        where: { jobId },
        update: {
          title: jobTitle || undefined,
          recruiterId: recruiterId || undefined,
          companyId: companyId || undefined,
        },
        create: {
          jobId,
          title: jobTitle || 'Tin tuyển dụng',
          recruiterId: recruiterId || null,
          companyId: companyId || null,
        },
      });

      const application = await tx.application.create({
        data: {
          jobSeekerId,
          jobId,
          cvId: cvId || null,
          cvUrl: cvUrl || null,
          cvTitle: cvTitle || null,
          coverLetter: coverLetter || null,
          applicationStatus: 'APPLIED',
        },
        include: {
          jobPost: true,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: application.applicationId,
          applicationStatus: 'APPLIED',
          changedBy: jobSeekerId,
          note: 'Ứng viên nộp hồ sơ ứng tuyển',
        },
      });

      return application;
    });
  }

  // Mở lại đơn ứng tuyển đã rút (WITHDRAWN) khi ứng viên nộp lại vào cùng tin tuyển dụng
  async reapplyApplication(
    applicationId,
    {
      jobSeekerId,
      jobId,
      cvId,
      cvUrl,
      cvTitle,
      coverLetter,
      jobTitle,
      recruiterId,
      companyId,
    }
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.jobPost.upsert({
        where: { jobId },
        update: {
          title: jobTitle || undefined,
          recruiterId: recruiterId || undefined,
          companyId: companyId || undefined,
        },
        create: {
          jobId,
          title: jobTitle || 'Tin tuyển dụng',
          recruiterId: recruiterId || null,
          companyId: companyId || null,
        },
      });

      const application = await tx.application.update({
        where: { applicationId },
        data: {
          cvId: cvId || null,
          cvUrl: cvUrl || null,
          cvTitle: cvTitle || null,
          coverLetter: coverLetter || null,
          applicationStatus: 'APPLIED',
          appliedAt: new Date(),
          lastRemindedAt: null,
          reminderCount: 0,
        },
        include: {
          jobPost: true,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: application.applicationId,
          applicationStatus: 'APPLIED',
          changedBy: jobSeekerId,
          note: 'Ứng viên nộp lại hồ sơ ứng tuyển',
        },
      });

      return application;
    });
  }

  // Tìm đơn ứng tuyển theo applicationId kèm chi tiết Job và lịch sử trạng thái
  async findApplicationById(applicationId) {
    const application = await prisma.application.findUnique({
      where: { applicationId },
      include: applicantDetails,
    });
    return withJobSeeker(application);
  }

  // Tìm đơn ứng tuyển của 1 ứng viên đối với 1 công việc cụ thể
  async findApplicationBySeekerAndJob(jobSeekerId, jobId) {
    if (!jobSeekerId || !jobId) return null;
    return prisma.application.findFirst({
      where: {
        jobSeekerId,
        jobId,
      },
      orderBy: {
        appliedAt: 'desc',
      },
    });
  }

  // Lấy danh sách đơn ứng tuyển của ứng viên (có phân trang & lọc trạng thái)
  async findApplicationsByJobSeeker(jobSeekerId, query = {}) {
    const { page, limit, skip, take } = parsePagination(query);

    const where = { jobSeekerId };
    if (query.status) {
      where.applicationStatus = query.status;
    }

    const [totalItems, applications] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        skip,
        take,
        orderBy: { appliedAt: 'desc' },
        include: {
          jobPost: true,
          statusHistories: {
            orderBy: { changedAt: 'desc' },
          },
        },
      }),
    ]);

    return formatPaginationResponse({
      data: applications,
      total: totalItems,
      page,
      limit,
    });
  }

  // Lấy danh sách đơn ứng tuyển của một tin tuyển dụng (Dành cho nhà tuyển dụng)
  async findApplicationsByJobId(jobId, query = {}) {
    const { page, limit, skip, take } = parsePagination(query);

    const where = { jobId };
    if (query.status && query.status !== 'ALL') {
      const statuses = String(query.status)
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      if (statuses.length === 1) {
        where.applicationStatus = statuses[0];
      } else if (statuses.length > 1) {
        where.applicationStatus = { in: statuses };
      }
    }

    const [totalItems, applications] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        skip,
        take,
        orderBy: { appliedAt: 'desc' },
        include: applicantDetails,
      }),
    ]);

    return formatPaginationResponse({
      data: applications.map(withJobSeeker),
      total: totalItems,
      page,
      limit,
    });
  }

  // Lấy danh sách toàn bộ hồ sơ ứng viên của các tin tuyển dụng thuộc về nhà tuyển dụng
  async findApplicationsByRecruiter(recruiterId, query = {}, companyId = null, isAdmin = false) {
    const { page, limit, skip, take } = parsePagination(query);

    const baseWhere = {};
    if (!isAdmin) {
      const jobCondition = companyId
        ? {
            OR: [
              { companyId },
              { recruiterId },
            ],
          }
        : { recruiterId };
      baseWhere.jobPost = jobCondition;
    }

    if (query.jobId && query.jobId !== 'all') {
      baseWhere.jobId = query.jobId;
    }

    const where = { ...baseWhere };

    if (query.status && query.status !== 'ALL') {
      const statuses = String(query.status)
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      if (statuses.length === 1) {
        where.applicationStatus = statuses[0];
      } else if (statuses.length > 1) {
        where.applicationStatus = { in: statuses };
      }
    }

    const [totalItems, applications, statusGroups] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        skip,
        take,
        orderBy: { appliedAt: 'desc' },
        include: applicantDetails,
      }),
      prisma.application.groupBy({
        by: ['applicationStatus'],
        where: baseWhere,
        _count: { applicationId: true },
      }),
    ]);

    const byStatus = {
      APPLIED: 0,
      VIEWED: 0,
      REVIEWING: 0,
      INTERVIEW: 0,
      HIRED: 0,
      REJECTED: 0,
      WITHDRAWN: 0,
    };
    let summaryTotal = 0;
    for (const row of Array.isArray(statusGroups) ? statusGroups : []) {
      const count = row?._count?.applicationId ?? row?._count?._all ?? 0;
      if (row?.applicationStatus && row.applicationStatus in byStatus) {
        byStatus[row.applicationStatus] = count;
      }
      summaryTotal += count;
    }

    return {
      ...formatPaginationResponse({
        data: applications.map(withJobSeeker),
        total: totalItems,
        page,
        limit,
      }),
      summary: {
        total: summaryTotal,
        ...byStatus,
      },
    };
  }

  // Cập nhật trạng thái đơn ứng tuyển và thêm lịch sử trạng thái
  async updateApplicationStatus(applicationId, { status, changedBy, note, internalNote }) {
    return prisma.$transaction(async (tx) => {
      await tx.application.update({
        where: { applicationId },
        data: {
          applicationStatus: status,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          applicationStatus: status,
          changedBy: changedBy || null,
          note: note || null,
          internalNote: internalNote || null,
        },
      });

      const application = await tx.application.findUnique({
        where: { applicationId },
        include: applicantDetails,
      });
      return withJobSeeker(application);
    });
  }

  // Rút đơn ứng tuyển (Chuyển trạng thái sang WITHDRAWN)
  async withdrawApplication(applicationId, jobSeekerId, note = 'Ứng viên chủ động rút đơn') {
    return this.updateApplicationStatus(applicationId, {
      status: 'WITHDRAWN',
      changedBy: jobSeekerId,
      note,
    });
  }

  // Cập nhật thông tin nhắc nhở NTD xem hồ sơ
  async updateApplicationReminder(applicationId) {
    return prisma.application.update({
      where: { applicationId },
      data: {
        lastRemindedAt: new Date(),
        reminderCount: { increment: 1 },
      },
      include: {
        jobPost: true,
      },
    });
  }
}

export default new ApplicationRepository();

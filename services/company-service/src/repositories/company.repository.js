import prisma from '../config/prisma.js';

class CompanyRepository {
  async findByTaxCode(taxCode) {
    return prisma.company.findUnique({
      where: { taxCode },
      include: {
        documents: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async findByRecruiterId(recruiterId) {
    return prisma.company.findFirst({
      where: { recruiterId },
      include: {
        documents: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }


  async findPublicFilterOptions() {
    const where = { verificationStatus: 'APPROVED' };
    const [industries, provinces, sizes] = await Promise.all([
      prisma.company.groupBy({ by: ['industry'], where, orderBy: { industry: 'asc' } }),
      prisma.company.groupBy({ by: ['province'], where, orderBy: { province: 'asc' } }),
      prisma.company.groupBy({ by: ['companySize'], where, orderBy: { companySize: 'asc' } }),
    ]);
    return {
      industries: industries.map(({ industry }) => industry).filter((value) => value.trim()),
      provinces: provinces.map(({ province }) => province).filter((value) => value.trim()),
      sizes: sizes.map(({ companySize }) => companySize),
    };
  }

  async findAndCountAll({ where = {}, skip = 0, take = 10, orderBy = { createdAt: 'desc' } }) {
    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          documents: true,
          verifications: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.company.count({ where }),
    ]);

    return { companies, total };
  }

  async findById(companyId) {
    return prisma.company.findUnique({
      where: { companyId },
      include: {
        documents: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async incrementViewCount(companyId) {
    return prisma.company.update({
      where: { companyId },
      data: { viewCount: { increment: 1 } },
      select: {
        companyId: true,
        viewCount: true,
      },
    });
  }

  async createCompany({ companyData, documentData }) {
    return prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: companyData,
      });

      if (documentData) {
        await tx.companyDocument.create({
          data: {
            ...documentData,
            companyId: company.companyId,
          },
        });
      }

      await tx.companyVerification.create({
        data: {
          companyId: company.companyId,
          status: 'PENDING',
        },
      });

      return tx.company.findUnique({
        where: { companyId: company.companyId },
        include: {
          documents: true,
          verifications: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });
  }

  async updateCompanyVerification({ companyId, companyData, documentData }) {
    return prisma.$transaction(async (tx) => {
      if (documentData) {
        // Lưu document mới
        await tx.companyDocument.create({
          data: {
            ...documentData,
            companyId,
          },
        });
      }

      // Tạo bản ghi log verification mới
      await tx.companyVerification.create({
        data: {
          companyId,
          status: 'PENDING',
        },
      });

      return tx.company.update({
        where: { companyId },
        data: {
          ...companyData,
          verificationStatus: 'PENDING',
        },
        include: {
          documents: true,
          verifications: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });
  }

  async updateCompany(companyId, companyData) {
    return prisma.company.update({
      where: { companyId },
      data: companyData,
      include: {
        documents: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async updateVerificationStatus(companyId, status, { rejectionReason, adminNote, verifiedBy } = {}) {
    return prisma.$transaction(async (tx) => {
      await tx.companyVerification.create({
        data: {
          companyId,
          status,
          rejectionReason: rejectionReason || null,
          adminNote: adminNote || null,
          verifiedBy: verifiedBy || null,
          verifiedAt: new Date(),
        },
      });

      return tx.company.update({
        where: { companyId },
        data: {
          verificationStatus: status,
        },
        include: {
          documents: true,
          verifications: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });
  }

  async deleteById(companyId) {
    return prisma.company.delete({
      where: { companyId },
    });
  }
}

export default new CompanyRepository();
export { CompanyRepository };

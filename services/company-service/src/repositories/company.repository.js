import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { normalizeVietnameseText } from '../constants/industryGroups.js';

export const PUBLIC_COMPANY_SELECT = {
  companyId: true,
  companyName: true,
  description: true,
  logo: true,
  environmentImages: true,
  website: true,
  companySize: true,
  industry: true,
  foundedYear: true,
  province: true,
  address: true,
  verificationStatus: true,
  viewCount: true,
  createdAt: true,
  updatedAt: true,
};

export const ADMIN_COMPANY_SELECT = {
  ...PUBLIC_COMPANY_SELECT,
  recruiterId: true,
  email: true,
  phone: true,
  taxCode: true,
  documents: {
    orderBy: { createdAt: 'desc' },
    select: {
      documentType: true,
      fileName: true,
      fileUrl: true,
    },
  },
  verifications: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: {
      verificationId: true,
      status: true,
      rejectionReason: true,
      adminNote: true,
      verifiedBy: true,
      verifiedAt: true,
      createdAt: true,
    },
  },
};

const MAX_JOB_SORT_CANDIDATES = 2000;

const escapeLike = (value = '') =>
  String(value).replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');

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

  _buildPrismaOrderBy(sortBy = 'default', order = 'desc') {
    const safeOrder = order === 'asc' ? 'asc' : 'desc';
    if (sortBy === 'companyName' || sortBy === 'name') {
      return { companyName: safeOrder };
    }
    if (sortBy === 'views') {
      return [{ viewCount: 'desc' }, { createdAt: 'desc' }];
    }
    if (sortBy === 'createdAt' || sortBy === 'newest') {
      return { createdAt: safeOrder };
    }
    return [{ viewCount: 'desc' }, { createdAt: 'desc' }];
  }

  _buildRawOrderBy(sortBy = 'default', order = 'desc', hasSearch = false) {
    const isAsc = order === 'asc';
    if (sortBy === 'companyName' || sortBy === 'name') {
      return isAsc
        ? Prisma.sql`ORDER BY c."companyName" ASC, c."createdAt" DESC`
        : Prisma.sql`ORDER BY c."companyName" DESC, c."createdAt" DESC`;
    }
    if (sortBy === 'views') {
      return Prisma.sql`ORDER BY c."viewCount" DESC, c."createdAt" DESC`;
    }
    if (sortBy === 'createdAt' || sortBy === 'newest') {
      return isAsc
        ? Prisma.sql`ORDER BY c."createdAt" ASC`
        : Prisma.sql`ORDER BY c."createdAt" DESC`;
    }
    if (hasSearch) {
      return Prisma.sql`ORDER BY "_relevance" DESC, c."viewCount" DESC, c."createdAt" DESC`;
    }
    return Prisma.sql`ORDER BY c."viewCount" DESC, c."createdAt" DESC`;
  }

  _buildRawWhereSql({
    verificationStatus,
    search,
    province,
    industryTermGroups = [],
    sizes = [],
    isAdmin = false,
  }) {
    const conditions = [];

    if (verificationStatus && verificationStatus !== 'ALL') {
      conditions.push(Prisma.sql`c."verificationStatus"::text = ${verificationStatus}`);
    }

    if (province && province.trim() && province.trim().toLowerCase() !== 'all') {
      const normProvince = escapeLike(normalizeVietnameseText(province));
      const pattern = `%${normProvince}%`;
      conditions.push(
        Prisma.sql`lower(public.immutable_unaccent(c."province")) LIKE ${pattern} ESCAPE '\\'`
      );
    }

    if (Array.isArray(sizes) && sizes.length > 0) {
      conditions.push(Prisma.sql`c."companySize"::text IN (${Prisma.join(sizes)})`);
    }

    if (Array.isArray(industryTermGroups) && industryTermGroups.length > 0) {
      const groupClauses = [];
      for (const terms of industryTermGroups) {
        const termClauses = [];
        for (const term of terms) {
          const normTerm = escapeLike(normalizeVietnameseText(term));
          if (!normTerm) continue;
          const pattern = `%${normTerm}%`;
          termClauses.push(
            Prisma.sql`(lower(public.immutable_unaccent(c."industry")) LIKE ${pattern} ESCAPE '\\' OR lower(public.immutable_unaccent(c."companyName")) LIKE ${pattern} ESCAPE '\\')`
          );
        }
        if (termClauses.length > 0) {
          groupClauses.push(Prisma.sql`(${Prisma.join(termClauses, ' OR ')})`);
        }
      }
      if (groupClauses.length > 0) {
        conditions.push(Prisma.sql`(${Prisma.join(groupClauses, ' OR ')})`);
      }
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      const normSearch = normalizeVietnameseText(trimmedSearch);
      const likePattern = `%${escapeLike(normSearch)}%`;

      if (isAdmin) {
        conditions.push(
          Prisma.sql`(
            lower(public.immutable_unaccent(c."companyName")) LIKE ${likePattern} ESCAPE '\\'
            OR lower(c."taxCode") LIKE ${likePattern} ESCAPE '\\'
            OR lower(c."email") LIKE ${likePattern} ESCAPE '\\'
            OR lower(public.immutable_unaccent(c."province")) LIKE ${likePattern} ESCAPE '\\'
            OR lower(public.immutable_unaccent(c."industry")) LIKE ${likePattern} ESCAPE '\\'
            OR (length(${normSearch}) >= 3 AND similarity(lower(public.immutable_unaccent(c."companyName")), ${normSearch}) > 0.25)
          )`
        );
      } else {
        conditions.push(
          Prisma.sql`(
            lower(public.immutable_unaccent(c."companyName")) LIKE ${likePattern} ESCAPE '\\'
            OR lower(public.immutable_unaccent(c."industry")) LIKE ${likePattern} ESCAPE '\\'
            OR lower(public.immutable_unaccent(COALESCE(c."description", ''))) LIKE ${likePattern} ESCAPE '\\'
            OR (length(${normSearch}) >= 3 AND similarity(lower(public.immutable_unaccent(c."companyName")), ${normSearch}) > 0.25)
          )`
        );
      }
    }

    return conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
      : Prisma.empty;
  }

  _buildRelevanceSelectSql(search) {
    const trimmed = search?.trim();
    if (!trimmed) {
      return Prisma.sql`0::float8 AS "_relevance"`;
    }
    const normSearch = normalizeVietnameseText(trimmed);
    const prefixPattern = `${escapeLike(normSearch)}%`;
    const likePattern = `%${escapeLike(normSearch)}%`;

    return Prisma.sql`(
      CASE
        WHEN lower(public.immutable_unaccent(c."companyName")) = ${normSearch} THEN 100
        WHEN lower(public.immutable_unaccent(c."companyName")) LIKE ${prefixPattern} ESCAPE '\\' THEN 60
        WHEN lower(public.immutable_unaccent(c."companyName")) LIKE ${likePattern} ESCAPE '\\' THEN 35
        ELSE 0
      END
      + CASE WHEN lower(public.immutable_unaccent(c."industry")) LIKE ${likePattern} ESCAPE '\\' THEN 15 ELSE 0 END
      + CASE WHEN lower(public.immutable_unaccent(COALESCE(c."description", ''))) LIKE ${likePattern} ESCAPE '\\' THEN 5 ELSE 0 END
      + COALESCE(similarity(lower(public.immutable_unaccent(c."companyName")), ${normSearch}), 0) * 25
    )::float8 AS "_relevance"`;
  }

  _hasTextFilters({ search, province, industryTermGroups }) {
    return Boolean(
      (search && search.trim()) ||
        (province && province.trim() && province.trim().toLowerCase() !== 'all') ||
        (Array.isArray(industryTermGroups) && industryTermGroups.length > 0)
    );
  }

  /**
   * Tìm kiếm & phân trang công khai (luôn chỉ trả APPROVED, dùng select gọn không lộ thông tin nhạy cảm).
   */
  async findPublicList({
    search,
    province,
    industryTermGroups = [],
    sizes = [],
    skip = 0,
    take = 10,
    sortBy = 'default',
    order = 'desc',
  }) {
    const useRaw = this._hasTextFilters({ search, province, industryTermGroups });

    if (!useRaw) {
      const where = { verificationStatus: 'APPROVED' };
      if (sizes.length > 0) {
        where.companySize = sizes.length === 1 ? sizes[0] : { in: sizes };
      }

      const [companies, total] = await Promise.all([
        prisma.company.findMany({
          where,
          skip,
          take,
          orderBy: this._buildPrismaOrderBy(sortBy, order),
          select: PUBLIC_COMPANY_SELECT,
        }),
        prisma.company.count({ where }),
      ]);

      return { companies, total };
    }

    const whereSql = this._buildRawWhereSql({
      verificationStatus: 'APPROVED',
      search,
      province,
      industryTermGroups,
      sizes,
      isAdmin: false,
    });
    const relevanceSql = this._buildRelevanceSelectSql(search);
    const orderBySql = this._buildRawOrderBy(sortBy, order, Boolean(search?.trim()));

    const rows = await prisma.$queryRaw`
      SELECT
        c."companyId",
        c."companyName",
        c."description",
        c."logo",
        c."environmentImages",
        c."website",
        c."companySize"::text AS "companySize",
        c."industry",
        c."foundedYear",
        c."province",
        c."address",
        c."verificationStatus"::text AS "verificationStatus",
        c."viewCount",
        c."createdAt",
        c."updatedAt",
        ${relevanceSql},
        COUNT(*) OVER()::int AS "totalCount"
      FROM "companies" c
      ${whereSql}
      ${orderBySql}
      LIMIT ${take} OFFSET ${skip}
    `;

    let total = rows[0]?.totalCount ?? 0;
    if (rows.length === 0 && skip > 0) {
      const countRows = await prisma.$queryRaw`
        SELECT COUNT(*)::int AS "totalCount"
        FROM "companies" c
        ${whereSql}
      `;
      total = countRows[0]?.totalCount ?? 0;
    }

    const companies = rows.map(({ totalCount: _t, _relevance, ...rest }) => rest);
    return { companies, total };
  }

  /**
   * Lấy danh sách ID công ty APPROVED khớp bộ lọc để sắp xếp theo số lượng việc làm ở tầng service.
   */
  async findPublicIdsForJobSort({
    search,
    province,
    industryTermGroups = [],
    sizes = [],
  }) {
    const useRaw = this._hasTextFilters({ search, province, industryTermGroups });

    if (!useRaw) {
      const where = { verificationStatus: 'APPROVED' };
      if (sizes.length > 0) {
        where.companySize = sizes.length === 1 ? sizes[0] : { in: sizes };
      }

      return prisma.company.findMany({
        where,
        select: {
          companyId: true,
          viewCount: true,
          createdAt: true,
        },
        orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
        take: MAX_JOB_SORT_CANDIDATES,
      });
    }

    const whereSql = this._buildRawWhereSql({
      verificationStatus: 'APPROVED',
      search,
      province,
      industryTermGroups,
      sizes,
      isAdmin: false,
    });

    return prisma.$queryRaw`
      SELECT
        c."companyId",
        c."viewCount",
        c."createdAt"
      FROM "companies" c
      ${whereSql}
      ORDER BY c."viewCount" DESC, c."createdAt" DESC
      LIMIT ${MAX_JOB_SORT_CANDIDATES}
    `;
  }

  /**
   * Lấy chi tiết public cho một trang các companyId đã sắp xếp sẵn.
   */
  async findPublicByIds(companyIds = []) {
    if (!Array.isArray(companyIds) || companyIds.length === 0) return [];
    const companies = await prisma.company.findMany({
      where: {
        companyId: { in: companyIds },
        verificationStatus: 'APPROVED',
      },
      select: PUBLIC_COMPANY_SELECT,
    });

    const byId = new Map(companies.map((c) => [c.companyId, c]));
    return companyIds.map((id) => byId.get(id)).filter(Boolean);
  }

  /**
   * Gợi ý tên công ty nhanh (Autocomplete).
   */
  async suggestPublicCompanies(query, limit = 5) {
    const normQuery = normalizeVietnameseText(query);
    if (!normQuery) return [];
    const prefixPattern = `${escapeLike(normQuery)}%`;
    const likePattern = `%${escapeLike(normQuery)}%`;

    return prisma.$queryRaw`
      SELECT
        c."companyId",
        c."companyName",
        c."logo",
        c."industry",
        c."province"
      FROM "companies" c
      WHERE c."verificationStatus"::text = 'APPROVED'
        AND (
          lower(public.immutable_unaccent(c."companyName")) LIKE ${likePattern} ESCAPE '\\'
          OR (length(${normQuery}) >= 3 AND similarity(lower(public.immutable_unaccent(c."companyName")), ${normQuery}) > 0.25)
        )
      ORDER BY
        CASE
          WHEN lower(public.immutable_unaccent(c."companyName")) LIKE ${prefixPattern} ESCAPE '\\' THEN 2
          WHEN lower(public.immutable_unaccent(c."companyName")) LIKE ${likePattern} ESCAPE '\\' THEN 1
          ELSE 0
        END DESC,
        similarity(lower(public.immutable_unaccent(c."companyName")), ${normQuery}) DESC,
        c."viewCount" DESC
      LIMIT ${limit}
    `;
  }

  /**
   * Tìm kiếm & phân trang cho Admin (mọi trạng thái, hỗ trợ tìm theo tên, MST, email, tỉnh thành).
   */
  async findAdminList({
    verificationStatus = 'ALL',
    search,
    province,
    industryTermGroups = [],
    sizes = [],
    skip = 0,
    take = 10,
    sortBy = 'createdAt',
    order = 'desc',
  }) {
    const useRaw = this._hasTextFilters({ search, province, industryTermGroups });

    if (!useRaw) {
      const where = {};
      if (verificationStatus && verificationStatus !== 'ALL') {
        where.verificationStatus = verificationStatus;
      }
      if (sizes.length > 0) {
        where.companySize = sizes.length === 1 ? sizes[0] : { in: sizes };
      }

      const [companies, total] = await Promise.all([
        prisma.company.findMany({
          where,
          skip,
          take,
          orderBy: this._buildPrismaOrderBy(sortBy, order),
          select: ADMIN_COMPANY_SELECT,
        }),
        prisma.company.count({ where }),
      ]);

      return { companies, total };
    }

    const whereSql = this._buildRawWhereSql({
      verificationStatus,
      search,
      province,
      industryTermGroups,
      sizes,
      isAdmin: true,
    });
    const relevanceSql = this._buildRelevanceSelectSql(search);
    const orderBySql = this._buildRawOrderBy(sortBy, order, Boolean(search?.trim()));

    const rows = await prisma.$queryRaw`
      SELECT
        c."companyId",
        c."recruiterId",
        c."companyName",
        c."description",
        c."logo",
        c."environmentImages",
        c."website",
        c."email",
        c."phone",
        c."taxCode",
        c."companySize"::text AS "companySize",
        c."industry",
        c."foundedYear",
        c."province",
        c."address",
        c."verificationStatus"::text AS "verificationStatus",
        c."viewCount",
        c."createdAt",
        c."updatedAt",
        lv."verificationId" AS "lvVerificationId",
        lv."status"::text AS "lvStatus",
        lv."rejectionReason" AS "lvRejectionReason",
        lv."adminNote" AS "lvAdminNote",
        lv."verifiedBy" AS "lvVerifiedBy",
        lv."verifiedAt" AS "lvVerifiedAt",
        lv."createdAt" AS "lvCreatedAt",
        ld."documentType"::text AS "ldDocumentType",
        ld."fileName" AS "ldFileName",
        ld."fileUrl" AS "ldFileUrl",
        ${relevanceSql},
        COUNT(*) OVER()::int AS "totalCount"
      FROM "companies" c
      LEFT JOIN LATERAL (
        SELECT
          v."verificationId",
          v."status",
          v."rejectionReason",
          v."adminNote",
          v."verifiedBy",
          v."verifiedAt",
          v."createdAt"
        FROM "company_verifications" v
        WHERE v."companyId" = c."companyId"
        ORDER BY v."createdAt" DESC
        LIMIT 1
      ) lv ON true
      LEFT JOIN LATERAL (
        SELECT
          d."documentType",
          d."fileName",
          d."fileUrl"
        FROM "company_documents" d
        WHERE d."companyId" = c."companyId"
        ORDER BY
          CASE WHEN d."documentType"::text = 'BUSINESS_LICENSE' THEN 0 ELSE 1 END ASC,
          d."createdAt" DESC
        LIMIT 1
      ) ld ON true
      ${whereSql}
      ${orderBySql}
      LIMIT ${take} OFFSET ${skip}
    `;

    let total = rows[0]?.totalCount ?? 0;
    if (rows.length === 0 && skip > 0) {
      const countRows = await prisma.$queryRaw`
        SELECT COUNT(*)::int AS "totalCount"
        FROM "companies" c
        ${whereSql}
      `;
      total = countRows[0]?.totalCount ?? 0;
    }

    const companies = rows.map((row) => {
      const {
        totalCount: _t,
        _relevance,
        lvVerificationId,
        lvStatus,
        lvRejectionReason,
        lvAdminNote,
        lvVerifiedBy,
        lvVerifiedAt,
        lvCreatedAt,
        ldDocumentType,
        ldFileName,
        ldFileUrl,
        ...companyFields
      } = row;

      return {
        ...companyFields,
        documents: ldFileUrl
          ? [
              {
                documentType: ldDocumentType,
                fileName: ldFileName,
                fileUrl: ldFileUrl,
              },
            ]
          : [],
        verifications: lvVerificationId
          ? [
              {
                verificationId: lvVerificationId,
                status: lvStatus,
                rejectionReason: lvRejectionReason,
                adminNote: lvAdminNote,
                verifiedBy: lvVerifiedBy,
                verifiedAt: lvVerifiedAt,
                createdAt: lvCreatedAt,
              },
            ]
          : [],
      };
    });

    return { companies, total };
  }

  /**
   * Thống kê số lượng công ty theo từng trạng thái thẩm định cho Admin.
   */
  async getVerificationStats() {
    const groups = await prisma.company.groupBy({
      by: ['verificationStatus'],
      _count: { _all: true },
    });

    const stats = {
      ALL: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      ADDITIONAL_INFO_REQUIRED: 0,
    };

    for (const g of groups) {
      const count = g._count?._all ?? 0;
      if (g.verificationStatus in stats) {
        stats[g.verificationStatus] = count;
      }
      stats.ALL += count;
    }

    return stats;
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
        select: PUBLIC_COMPANY_SELECT,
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

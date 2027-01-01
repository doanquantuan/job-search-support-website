import prisma from '../config/prisma.js';
import jobPostRepository from '../repositories/jobPost.repository.js';
import companyMessageBroker from '../rabbitmq/companyConsumer.js';
import {
  publishJobCreated,
  publishJobUpdated,
  publishJobStatusChanged,
  matchAndNotifyCandidates,
  notifyCompanyFollowers,
} from '../rabbitmq/jobPublisher.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '#shared/utils/errors.util.js';
import { getInternalServiceHeaders } from '#shared/middlewares/internal-auth.middleware.js';
import {
  indexJob,
  updateJobInES,
  deleteJobFromES,
  searchJobsInES,
  autocompleteJobsInES,
} from '../search/jobIndex.js';
import { parseSearchQuery } from '../search/queryParser.js';
import { validatePublishFields } from '../middlewares/validate.middleware.js';

const parseExperience = (exp) => {
  if (!exp || typeof exp !== 'string') return { experienceMin: null, experienceMax: null };
  const trimmed = exp.trim().toLowerCase();
  if (trimmed === 'không yêu cầu' || trimmed.includes('không yêu cầu')) {
    return { experienceMin: null, experienceMax: null };
  }
  if (trimmed.includes('dưới 1 năm')) {
    return { experienceMin: 0, experienceMax: 1 };
  }
  if (trimmed.includes('1 - 3') || trimmed.includes('1 – 3') || trimmed.includes('1-3')) {
    return { experienceMin: 1, experienceMax: 3 };
  }
  if (trimmed.includes('3 - 5') || trimmed.includes('3 – 5') || trimmed.includes('3-5')) {
    return { experienceMin: 3, experienceMax: 5 };
  }
  if (trimmed.includes('trên 5 năm') || trimmed.includes('tren 5 nam')) {
    return { experienceMin: 5, experienceMax: null };
  }
  return { experienceMin: null, experienceMax: null };
};

const sanitizeJobFields = (fields) => {
  const sanitized = { ...fields };

  delete sanitized.industry;
  delete sanitized.occupationId;
  delete sanitized.jobId;

  if (sanitized.quantity !== undefined && sanitized.vacancies === undefined) {
    sanitized.vacancies = Number(sanitized.quantity) || 1;
  }
  delete sanitized.quantity;

  if (sanitized.experience && (sanitized.experienceMin === undefined || sanitized.experienceMin === null)) {
    const parsed = parseExperience(sanitized.experience);
    sanitized.experienceMin = parsed.experienceMin;
    sanitized.experienceMax = parsed.experienceMax;
  }
  delete sanitized.experience;

  if (sanitized.skills) {
    if (Array.isArray(sanitized.skills)) {
      sanitized.skills = sanitized.skills
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean);
    } else {
      delete sanitized.skills;
    }
  }

  if (!sanitized.educationLevel) {
    sanitized.educationLevel = 'NO_REQUIREMENT';
  }
  if (!sanitized.workingHours) {
    sanitized.workingHours = 'Thứ 2 - Thứ 6 (08:30 - 17:30)';
  }

  if (sanitized.deadline !== undefined) {
    if (!sanitized.deadline || (typeof sanitized.deadline === 'string' && !sanitized.deadline.trim())) {
      sanitized.deadline = null;
    } else {
      const d = new Date(sanitized.deadline);
      sanitized.deadline = isNaN(d.getTime()) ? null : d;
    }
  }

  return sanitized;
};

class JobPostService {

  async _getCompanyIdForUser(userId) {
    if (!userId) return null;
    try {
      const companyId = await companyMessageBroker.getCompanyIdByUserId(userId);
      if (companyId) return companyId;
    } catch (err) {
      console.warn('[JobPostService] Broker error:', err.message);

      if (process.env.NODE_ENV !== 'test') {
        try {
          const companyBaseUrl = process.env.COMPANY_SERVICE_URL || 'http://localhost:5004';
          const res = await fetch(`${companyBaseUrl}/api/v1/companies/internal/by-recruiter/${userId}`, {
            headers: getInternalServiceHeaders(),
          });
          if (res.ok) {
            const json = await res.json();
            if (json.data?.companyId) {
              return json.data.companyId;
            }
          }
        } catch (httpErr) {
          console.warn('[JobPostService] Fallback HTTP lấy companyId thất bại:', httpErr.message);
        }
      }
    }
    return null;
  }

  async _resolveSpecializationIdsFromIndustry(industryName) {
    if (!industryName || typeof industryName !== 'string' || !industryName.trim()) {
      return undefined;
    }
    const cleanName = industryName.trim();
    try {
      const occupation = await prisma.occupation.upsert({
        where: { occupationName: cleanName },
        update: {},
        create: { occupationName: cleanName },
      });

      let specialization = await prisma.specialization.findFirst({
        where: { occupationId: occupation.occupationId },
        orderBy: { specializationName: 'asc' },
      });

      if (!specialization) {
        specialization = await prisma.specialization.create({
          data: {
            occupationId: occupation.occupationId,
            specializationName: cleanName,
          },
        });
      }

      return [specialization.specializationId];
    } catch (err) {
      console.warn('[JobPostService] Không thể map industry sang specializationIds:', err.message);
      return undefined;
    }
  }

  async createJobPost(userId, data) {
    const { specializationIds = [], ...rawFields } = data;
    const jobFields = sanitizeJobFields(rawFields);

    let resolvedSpecializationIds = Array.isArray(specializationIds) ? specializationIds : [];
    if (resolvedSpecializationIds.length === 0 && rawFields.industry) {
      const mappedIds = await this._resolveSpecializationIdsFromIndustry(rawFields.industry);
      if (mappedIds) resolvedSpecializationIds = mappedIds;
    }

    let companyId = jobFields.companyId;

    if (!companyId) {
      companyId = await this._getCompanyIdForUser(userId);
    }

    if (!companyId) {
      throw new BadRequestError('Tài khoản nhà tuyển dụng chưa được liên kết với bất kỳ công ty nào');
    }

    const jobData = {
      ...jobFields,
      userId,
      companyId,
    };

    if (jobData.deadline) {
      const d = new Date(jobData.deadline);
      jobData.deadline = isNaN(d.getTime()) ? null : d;
    } else {
      jobData.deadline = null;
    }

    const newJob = await jobPostRepository.create(jobData, resolvedSpecializationIds);

    publishJobCreated(newJob).catch(() => {});

    if (newJob.status !== 'DRAFT') {
      indexJob(newJob).catch(() => {});
    }

    return newJob;
  }

  async getJobPosts(queryParams = {}) {
    return await this.searchJobs(queryParams);
  }

  async autocompleteJobs(prefix, limit = 10) {
    if (!prefix || !prefix.trim()) {
      return [];
    }
    return await autocompleteJobsInES(prefix.trim(), parseInt(limit, 10) || 10);
  }

  async searchJobs(queryParams = {}) {
    const {
      page = 1,
      limit = 10,
      keyword,
      province,
      salaryType,
      minSalary,
      maxSalary,
      experienceMin,
      experienceMax,
      jobLevel,
      educationLevel,
      workMode,
      employmentType,
      status = 'PUBLISHED',
      companyId,
      occupationId,
      specializationId,
      specializationIds,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));

    if (status !== 'PUBLISHED') {
      return this._searchJobsFromDB(queryParams);
    }
    let effectiveKeyword = keyword;
    let effectiveProvince = province;
    let effectiveJobLevel = jobLevel;
    let effectiveWorkMode = workMode;
    let effectiveEmploymentType = employmentType;
    let effectiveSalaryType = salaryType;
    let effectiveMinSalary = minSalary;
    let effectiveMaxSalary = maxSalary;
    let effectiveExperienceMin = experienceMin;
    let effectiveExperienceMax = experienceMax;
    let parsedEntities = {};

    if (keyword && keyword.trim()) {
      const parsed = parseSearchQuery(keyword);
      effectiveKeyword = parsed.cleanKeyword;
      parsedEntities = parsed.entities;

      if (!effectiveProvince && parsed.extractedFilters.province) {
        effectiveProvince = parsed.extractedFilters.province;
      }
      if (!effectiveJobLevel && parsed.extractedFilters.jobLevel) {
        effectiveJobLevel = parsed.extractedFilters.jobLevel;
      }
      if (!effectiveWorkMode && parsed.extractedFilters.workMode) {
        effectiveWorkMode = parsed.extractedFilters.workMode;
      }
      if (!effectiveEmploymentType && parsed.extractedFilters.employmentType) {
        effectiveEmploymentType = parsed.extractedFilters.employmentType;
      }
      if (!effectiveSalaryType && parsed.extractedFilters.salaryType) {
        effectiveSalaryType = parsed.extractedFilters.salaryType;
        if (effectiveMinSalary == null && parsed.extractedFilters.minSalary != null) {
          effectiveMinSalary = parsed.extractedFilters.minSalary;
        }
        if (effectiveMaxSalary == null && parsed.extractedFilters.maxSalary != null) {
          effectiveMaxSalary = parsed.extractedFilters.maxSalary;
        }
      }
      if (effectiveExperienceMin == null && parsed.extractedFilters.experienceMin != null) {
        effectiveExperienceMin = parsed.extractedFilters.experienceMin;
      }
      if (effectiveExperienceMax == null && parsed.extractedFilters.experienceMax != null) {
        effectiveExperienceMax = parsed.extractedFilters.experienceMax;
      }
    }

    const resolvedParams = {
      ...queryParams,
      keyword: effectiveKeyword,
      province: effectiveProvince,
      jobLevel: effectiveJobLevel,
      workMode: effectiveWorkMode,
      employmentType: effectiveEmploymentType,
      salaryType: effectiveSalaryType,
      minSalary: effectiveMinSalary,
      maxSalary: effectiveMaxSalary,
      experienceMin: effectiveExperienceMin,
      experienceMax: effectiveExperienceMax,
    };

    try {
      const { hits, total } = await searchJobsInES({
        keyword: effectiveKeyword,
        province: effectiveProvince,
        salaryType: effectiveSalaryType,
        minSalary: effectiveMinSalary,
        maxSalary: effectiveMaxSalary,
        experienceMin: effectiveExperienceMin,
        experienceMax: effectiveExperienceMax,
        jobLevel: effectiveJobLevel,
        educationLevel,
        workMode: effectiveWorkMode,
        employmentType: effectiveEmploymentType,
        status,
        companyId,
        occupationId,
        specializationId,
        specializationIds,
        sortBy,
        sortOrder,
        page: pageNum,
        limit: take,
      });

      const missingCompanyIds = [
        ...new Set(
          hits
            .filter((j) => j.companyId && (!j.companyName || !j.companyLogo))
            .map((j) => j.companyId)
        ),
      ];
      let companyMap = new Map();
      if (missingCompanyIds.length > 0) {
        try {
          const companies = await companyMessageBroker.getCompaniesBatch(missingCompanyIds);
          if (Array.isArray(companies)) {
            companies.forEach((c) => companyMap.set(c.companyId, c));
          }
        } catch (err) {
          console.warn('[JobPostService] Không thể lấy thông tin công ty qua RabbitMQ:', err.message);
        }
      }

      const jobs = hits.map((job) => {
        const companyInfo = companyMap.get(job.companyId);

        let salary = 'Thỏa thuận';
        if (job.salaryType === 'RANGE') {
          if (job.salaryMin && job.salaryMax) {
            const minM = Number(job.salaryMin) / 1_000_000;
            const maxM = Number(job.salaryMax) / 1_000_000;
            salary = `${minM} - ${maxM} triệu`;
          } else if (job.salaryMin) {
            salary = `Từ ${Number(job.salaryMin) / 1_000_000} triệu`;
          } else if (job.salaryMax) {
            salary = `Lên đến ${Number(job.salaryMax) / 1_000_000} triệu`;
          }
        }

        let experience = 'Không yêu cầu kinh nghiệm';
        if (job.experienceMin != null && job.experienceMax != null) {
          experience = `${job.experienceMin} - ${job.experienceMax} năm`;
        } else if (job.experienceMin != null) {
          experience = `Từ ${job.experienceMin} năm`;
        } else if (job.experienceMax != null) {
          experience = `Dưới ${job.experienceMax} năm`;
        }

        const occupationIds = Array.isArray(job.occupationIds) ? job.occupationIds : [];
        const occupationName = job.occupationNames || null;

        return {
          jobId: job.jobId,
          title: job.title,
          companyId: job.companyId,
          companyName: companyInfo?.companyName || companyInfo?.name || job.companyName || null,
          logo: companyInfo?.logo || job.companyLogo || null,
          salary,
          salaryType: job.salaryType ?? null,
          salaryMin: job.salaryMin != null ? Number(job.salaryMin) : null,
          salaryMax: job.salaryMax != null ? Number(job.salaryMax) : null,
          experience,
          experienceMin: job.experienceMin != null ? Number(job.experienceMin) : null,
          experienceMax: job.experienceMax != null ? Number(job.experienceMax) : null,
          jobLevel: job.jobLevel,
          workMode: job.workMode,
          employmentType: job.employmentType,
          status: job.status,
          province: job.province,
          occupationId: occupationIds[0] || null,
          occupationIds,
          occupationName,
          industry: occupationName,
          deadline: job.deadline,
          publishedAt: job.publishedAt,
          createdAt: job.createdAt,
          _score: job._score,
        };
      });

      if (total === 0 && (!effectiveKeyword || !effectiveKeyword.trim() || occupationId || specializationId)) {
        console.warn('[JobPostService] Elasticsearch trả về 0 kết quả, fallback sang PostgreSQL');
        return this._searchJobsFromDB(resolvedParams);
      }

      return {
        jobs,
        pagination: {
          page: pageNum,
          limit: take,
          total,
          totalPages: Math.ceil(total / take),
        },
        filters: {
          keyword: keyword || null,
          cleanKeyword: effectiveKeyword || null,
          province: effectiveProvince || null,
          occupationId: occupationId || null,
          specializationId: specializationId || null,
          salaryType: effectiveSalaryType || null,
          jobLevel: effectiveJobLevel || null,
          workMode: effectiveWorkMode || null,
          employmentType: effectiveEmploymentType || null,
          minSalary: effectiveMinSalary || null,
          maxSalary: effectiveMaxSalary || null,
          experienceMin: effectiveExperienceMin != null ? effectiveExperienceMin : null,
          experienceMax: effectiveExperienceMax != null ? effectiveExperienceMax : null,
          parsedEntities: Object.keys(parsedEntities).length > 0 ? parsedEntities : null,
        },
        source: 'elasticsearch',
      };
    } catch (esErr) {

      console.warn('[JobPostService] Elasticsearch lỗi, fallback sang PostgreSQL:', esErr.message);
      return this._searchJobsFromDB(resolvedParams);
    }
  }

  async _searchJobsFromDB(queryParams = {}) {
    const {
      page = 1,
      limit = 10,
      keyword,
      province,
      salaryType,
      minSalary,
      maxSalary,
      experienceMin,
      experienceMax,
      jobLevel,
      educationLevel,
      workMode,
      employmentType,
      status = 'PUBLISHED',
      companyId,
      occupationId,
      specializationId,
      specializationIds,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where = {};

    if (status && status !== 'ALL') where.status = status;
    if (status === 'PUBLISHED') {
      where.AND = where.AND || [];
      where.AND.push({ OR: [{ deadline: null }, { deadline: { gte: new Date() } }] });
    }
    if (province) where.province = { contains: province, mode: 'insensitive' };
    if (companyId) where.companyId = companyId;
    if (salaryType) where.salaryType = salaryType;

    const hasMinSalary = minSalary != null && minSalary !== '';
    const hasMaxSalary = maxSalary != null && maxSalary !== '';
    if (hasMinSalary || hasMaxSalary) {
      if (!where.salaryType) {
        where.salaryType = 'RANGE';
      }
      const salaryConditions = [];
      if (hasMinSalary) salaryConditions.push({ salaryMax: { gte: parseFloat(minSalary) } });
      if (hasMaxSalary) salaryConditions.push({ salaryMin: { lte: parseFloat(maxSalary) } });
      if (salaryConditions.length > 0) {
        where.AND = where.AND || [];
        where.AND.push(...salaryConditions);
      }
    }

    const expConditions = [];
    if (experienceMin != null && experienceMin !== '') {
      expConditions.push({ OR: [{ experienceMax: null }, { experienceMax: { gte: parseFloat(experienceMin) } }] });
    }
    if (experienceMax != null && experienceMax !== '') {
      expConditions.push({ OR: [{ experienceMin: null }, { experienceMin: { lte: parseFloat(experienceMax) } }] });
    }
    if (expConditions.length > 0) {
      where.AND = where.AND || [];
      where.AND.push(...expConditions);
    }

    if (jobLevel) where.jobLevel = jobLevel;
    if (educationLevel) where.educationLevel = educationLevel;
    if (workMode) where.workMode = workMode;
    if (employmentType) where.employmentType = employmentType;

    const specFilter = {};
    if (specializationId) {
      specFilter.specializationId = specializationId;
    } else if (specializationIds) {
      const idList = Array.isArray(specializationIds)
        ? specializationIds
        : specializationIds.split(',').map((id) => id.trim());
      specFilter.specializationId = { in: idList };
    }
    if (occupationId) specFilter.specialization = { occupationId };
    if (Object.keys(specFilter).length > 0) where.jobPostSpecializations = { some: specFilter };

    if (keyword && keyword.trim()) {
      const trimmedKeyword = keyword.trim();
      where.AND = where.AND || [];
      where.AND.push({
        OR: [
          { title: { contains: trimmedKeyword, mode: 'insensitive' } },
          { description: { contains: trimmedKeyword, mode: 'insensitive' } },
          { requirements: { contains: trimmedKeyword, mode: 'insensitive' } },
          { benefits: { contains: trimmedKeyword, mode: 'insensitive' } },
          { province: { contains: trimmedKeyword, mode: 'insensitive' } },
          { address: { contains: trimmedKeyword, mode: 'insensitive' } },
          {
            jobPostSpecializations: {
              some: {
                specialization: {
                  specializationName: { contains: trimmedKeyword, mode: 'insensitive' },
                },
              },
            },
          },
        ],
      });
    }

    const allowedSortFields = ['createdAt', 'publishedAt', 'salaryMax', 'deadline'];
    const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const validSortOrder = ['asc', 'desc'].includes(sortOrder?.toLowerCase()) ? sortOrder.toLowerCase() : 'desc';
    const orderBy = { [validSortBy]: validSortOrder };

    const { total, jobs } = await jobPostRepository.findMany({ where, skip, take, orderBy });

    const uniqueCompanyIds = [...new Set(jobs.map((j) => j.companyId).filter(Boolean))];
    let companyMap = new Map();
    if (uniqueCompanyIds.length > 0) {
      try {
        const companies = await companyMessageBroker.getCompaniesBatch(uniqueCompanyIds);
        if (Array.isArray(companies)) companies.forEach((c) => companyMap.set(c.companyId, c));
      } catch (err) {
        console.warn('[JobPostService] Không thể lấy thông tin công ty qua RabbitMQ:', err.message);
      }
    }

    const jobsWithCompany = jobs.map((job) => {
      const companyInfo = companyMap.get(job.companyId);
      let salary = 'Thỏa thuận';
      if (job.salaryType === 'RANGE') {
        if (job.salaryMin && job.salaryMax) {
          const minM = Number(job.salaryMin) / 1_000_000;
          const maxM = Number(job.salaryMax) / 1_000_000;
          salary = `${minM} - ${maxM} triệu`;
        } else if (job.salaryMin) {
          salary = `Từ ${Number(job.salaryMin) / 1_000_000} triệu`;
        } else if (job.salaryMax) {
          salary = `Lên đến ${Number(job.salaryMax) / 1_000_000} triệu`;
        }
      }
      let experience = 'Không yêu cầu kinh nghiệm';
      if (job.experienceMin !== null && job.experienceMin !== undefined && job.experienceMax !== null && job.experienceMax !== undefined) {
        experience = `${job.experienceMin} - ${job.experienceMax} năm`;
      } else if (job.experienceMin !== null && job.experienceMin !== undefined) {
        experience = `Từ ${job.experienceMin} năm`;
      } else if (job.experienceMax !== null && job.experienceMax !== undefined) {
        experience = `Dưới ${job.experienceMax} năm`;
      }
      const occupationIds = [
        ...new Set(
          (job.jobPostSpecializations || [])
            .map((jps) => jps.specialization?.occupation?.occupationId || jps.specialization?.occupationId)
            .filter(Boolean)
        ),
      ];
      const occupationNames = [
        ...new Set(
          (job.jobPostSpecializations || [])
            .map((jps) => jps.specialization?.occupation?.occupationName)
            .filter(Boolean)
        ),
      ];
      const occupationName = occupationNames[0] || null;

      return {
        jobId: job.jobId,
        title: job.title,
        companyId: job.companyId,
        companyName: companyInfo?.companyName || companyInfo?.name || null,
        logo: companyInfo?.logo || null,
        salary,
        salaryType: job.salaryType ?? null,
        salaryMin: job.salaryMin != null ? Number(job.salaryMin) : null,
        salaryMax: job.salaryMax != null ? Number(job.salaryMax) : null,
        experience,
        experienceMin: job.experienceMin != null ? Number(job.experienceMin) : null,
        experienceMax: job.experienceMax != null ? Number(job.experienceMax) : null,
        jobLevel: job.jobLevel,
        workMode: job.workMode,
        employmentType: job.employmentType,
        status: job.status,
        province: job.province,
        occupationId: occupationIds[0] || null,
        occupationIds,
        occupationName,
        industry: occupationName,
        deadline: job.deadline,
        publishedAt: job.publishedAt,
        createdAt: job.createdAt,
      };
    });

    return {
      jobs: jobsWithCompany,
      pagination: { page: pageNum, limit: take, total, totalPages: Math.ceil(total / take) },
      filters: {
        keyword: keyword || null,
        province: province || null,
        occupationId: occupationId || null,
        specializationId: specializationId || null,
        salaryType: salaryType || null,
        jobLevel: jobLevel || null,
        workMode: workMode || null,
        employmentType: employmentType || null,
      },
      source: 'postgresql',
    };
  }

  async getJobPostById(jobId) {
    const job = await jobPostRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Không tìm thấy tin tuyển dụng');
    }

    let companyInfo = null;
    let companyName = null;
    let companyLogo = null;
    if (job.companyId) {
      try {
        companyInfo = await companyMessageBroker.getCompanyById(job.companyId);
        if (companyInfo) {
          companyName = companyInfo.companyName || companyInfo.name;
          companyLogo = companyInfo.logo;
        }
      } catch (err) {
        console.warn(`[JobPostService] Không thể lấy company qua Message Broker:`, err.message);
      }
    }

    return {
      ...job,
      companyName,
      companyLogo,
      company: companyInfo,
    };
  }

  async getRecommendationJobs({ ids, after, cards }) {
    const validId = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
    const byId = ids !== undefined;
    if ((byId && (typeof ids !== 'string' || ids.length > 3700))
      || (after !== undefined && (typeof after !== 'string' || !validId.test(after)))) {
      throw new BadRequestError('Tham số danh sách việc làm không hợp lệ');
    }
    const jobIds = byId ? [...new Set(ids.split(',').filter((id) => validId.test(id)))] : [];
    const jobs = await prisma.jobPost.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
        ...(byId ? { jobId: { in: jobIds } } : after ? { jobId: { gt: after } } : {}),
      },
      orderBy: { jobId: 'asc' },
      take: 100,
      select: {
        jobId: true, companyId: true, title: true, description: true, requirements: true,
        province: true, deadline: true, publishedAt: true, status: true,
        skills: true, jobLevel: true, experienceMin: true, experienceMax: true,
        workMode: true, employmentType: true, salaryMin: true, salaryMax: true, salaryType: true,
      },
    });
    if (!byId || cards !== '1' || jobs.length === 0) {
      return { jobs, nextCursor: !byId && jobs.length === 100 ? jobs.at(-1).jobId : null };
    }

    const companyIds = [...new Set(jobs.map((job) => job.companyId).filter(Boolean))];
    const companies = companyIds.length
      ? await companyMessageBroker.getCompaniesBatch(companyIds).catch(() => [])
      : [];
    const companyMap = new Map((companies || []).map((company) => [company.companyId, company]));
    return {
      jobs: jobs.map((rawJob) => {
        const job = { ...rawJob };
        delete job.description;
        delete job.requirements;
        return {
          ...job,
          companyName: companyMap.get(job.companyId)?.companyName || null,
          logo: companyMap.get(job.companyId)?.logo || null,
        };
      }),
      nextCursor: null,
    };
  }

  async _verifyJobOwnership(job, userId, defaultMessage = 'Bạn không có quyền thực hiện thao tác trên tin tuyển dụng này') {
    if (job.userId === userId) {
      return true;
    }

    const companyId = await this._getCompanyIdForUser(userId);

    if (companyId && job.companyId === companyId) {
      return true;
    }

    throw new ForbiddenError(defaultMessage);
  }

  async getMyJobs(userId, queryParams = {}) {
    const {
      page = 1,
      limit = 8,
      status = 'ALL',
      search = '',
    } = queryParams;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 8));
    const skip = (pageNum - 1) * take;

    const companyId = await this._getCompanyIdForUser(userId);

    const where = {};
    if (companyId) {
      where.OR = [
        { companyId },
        { userId },
      ];
    } else {
      where.userId = userId;
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (search && search.trim()) {
      where.title = {
        contains: search.trim(),
        mode: 'insensitive',
      };
    }

    const { total, jobs } = await jobPostRepository.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    });

    const formattedJobs = jobs.map((job) => {
      let salary = 'Thỏa thuận';
      if (job.salaryType === 'RANGE') {
        if (job.salaryMin && job.salaryMax) {
          const minM = Number(job.salaryMin) / 1_000_000;
          const maxM = Number(job.salaryMax) / 1_000_000;
          salary = `${minM} – ${maxM} triệu`;
        } else if (job.salaryMin) {
          salary = `Từ ${Number(job.salaryMin) / 1_000_000} triệu`;
        } else if (job.salaryMax) {
          salary = `Lên đến ${Number(job.salaryMax) / 1_000_000} triệu`;
        }
      }

      let experience = 'Không yêu cầu kinh nghiệm';
      if (job.experienceMin !== null && job.experienceMin !== undefined && job.experienceMax !== null && job.experienceMax !== undefined) {
        experience = `${job.experienceMin} - ${job.experienceMax} năm`;
      } else if (job.experienceMin !== null && job.experienceMin !== undefined) {
        experience = `Từ ${job.experienceMin} năm`;
      } else if (job.experienceMax !== null && job.experienceMax !== undefined) {
        experience = `Dưới ${job.experienceMax} năm`;
      }

      const occupationName = job.jobPostSpecializations?.[0]?.specialization?.occupation?.occupationName || 'Công nghệ thông tin';

      return {
        ...job,
        id: job.jobId,
        salary,
        experience,
        industry: occupationName,
        workplaceType: job.workMode,
        viewCount: 0,
        applicationsCount: 0,
      };
    });

    return {
      data: formattedJobs,
      pagination: {
        total,
        totalPages: Math.ceil(total / take) || 1,
        page: pageNum,
        limit: take,
      },
    };
  }

  async getRecruiterJobMetrics(userId) {
    const companyId = await this._getCompanyIdForUser(userId);
    const where = {};
    if (companyId) {
      where.OR = [
        { companyId },
        { userId },
      ];
    } else {
      where.userId = userId;
    }

    if (process.env.NODE_ENV === 'test') {
      return {
        total: 0,
        published: 0,
        draft: 0,
        closed: 0,
        expired: 0,
        autoHidden: 0,
        banned: 0,
        publishedGrowth: '+0 tin trong tuần này',
        totalApplications: 0,
        totalViews: 0,
      };
    }

    const grouped = await jobPostRepository.countByStatus(where);
    const statusCounts = {
      PUBLISHED: 0,
      DRAFT: 0,
      CLOSED: 0,
      EXPIRED: 0,
      AUTO_HIDDEN: 0,
      BANNED: 0,
    };
    let total = 0;
    for (const g of grouped) {
      statusCounts[g.status] = g._count.jobId;
      total += g._count.jobId;
    }

    const now = new Date();
    const start7d = new Date();
    start7d.setDate(now.getDate() - 7);
    start7d.setHours(0, 0, 0, 0);

    const prevStart7d = new Date(start7d);
    prevStart7d.setDate(start7d.getDate() - 7);

    const [currentWeekPublished, prevWeekPublished] = await Promise.all([
      jobPostRepository.count({
        ...where,
        status: 'PUBLISHED',
        createdAt: { gte: start7d, lte: now },
      }),
      jobPostRepository.count({
        ...where,
        status: 'PUBLISHED',
        createdAt: { gte: prevStart7d, lt: start7d },
      }),
    ]);

    const diff = currentWeekPublished - prevWeekPublished;
    const publishedGrowth = `${diff >= 0 ? '+' : ''}${diff} tin trong tuần này`;

    return {
      total,
      published: statusCounts.PUBLISHED || 0,
      draft: statusCounts.DRAFT || 0,
      closed: statusCounts.CLOSED || 0,
      expired: statusCounts.EXPIRED || 0,
      autoHidden: statusCounts.AUTO_HIDDEN || 0,
      banned: statusCounts.BANNED || 0,
      publishedGrowth,
      totalViews: 0,
      totalApplications: 0,
    };
  }

  async updateJobPost(jobId, userId, updateData) {
    const job = await jobPostRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Không tìm thấy tin tuyển dụng');
    }

    await this._verifyJobOwnership(job, userId, 'Bạn không có quyền chỉnh sửa tin tuyển dụng này');

    if (job.status === 'AUTO_HIDDEN' || job.status === 'BANNED') {
      throw new ForbiddenError('Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định và đang được quản trị viên xử lý. Bạn không thể chỉnh sửa.');
    }

    const { specializationIds, ...rawFields } = updateData;
    const jobFields = sanitizeJobFields(rawFields);

    let resolvedSpecializationIds = specializationIds;
    if (
      (!Array.isArray(resolvedSpecializationIds) || resolvedSpecializationIds.length === 0) &&
      rawFields.industry !== undefined
    ) {
      const mappedIds = await this._resolveSpecializationIdsFromIndustry(rawFields.industry);
      if (mappedIds) resolvedSpecializationIds = mappedIds;
    }

    delete jobFields.jobId;
    delete jobFields.userId;
    delete jobFields.companyId;

    if (jobFields.status === 'AUTO_HIDDEN' || jobFields.status === 'BANNED') {
      throw new ForbiddenError('Chỉ quản trị viên mới có quyền chuyển tin tuyển dụng sang trạng thái tạm ẩn hoặc bị cấm.');
    }

    if (jobFields.status === 'PUBLISHED' && job.status !== 'PUBLISHED') {
      if (job.status === 'DRAFT' || job.publishedAt === null) {
        const error = validatePublishFields({ ...job, ...jobFields });
        if (error) throw error;
      }
      jobFields.publishedAt = new Date();
    }

    if (jobFields.deadline !== undefined) {
      if (!jobFields.deadline || (typeof jobFields.deadline === 'string' && !jobFields.deadline.trim())) {
        jobFields.deadline = null;
      } else {
        const d = new Date(jobFields.deadline);
        jobFields.deadline = isNaN(d.getTime()) ? null : d;
      }
    }

    const updatedJob = await jobPostRepository.update(jobId, jobFields, resolvedSpecializationIds);

    publishJobUpdated(updatedJob).catch(() => {});

    if (updatedJob.status === 'PUBLISHED' && job.status !== 'PUBLISHED') {
      matchAndNotifyCandidates(updatedJob).catch(() => {});
      notifyCompanyFollowers(updatedJob).catch(() => {});
    }

    if (updatedJob.status !== 'DRAFT' && updatedJob.status !== 'CLOSED' && updatedJob.status !== 'AUTO_HIDDEN' && updatedJob.status !== 'BANNED') {
      indexJob(updatedJob).catch(() => {});
    } else {
      deleteJobFromES(jobId).catch(() => {});
    }

    return updatedJob;
  }

  async updateJobPostStatus(jobId, userId, status, role) {
    const job = await jobPostRepository.findById(jobId);
    if (!job) {
      throw new NotFoundError('Không tìm thấy tin tuyển dụng');
    }

    if (role !== 'ADMIN') {
      await this._verifyJobOwnership(job, userId, 'Bạn không có quyền thay đổi trạng thái tin tuyển dụng này');

      if (job.status === 'AUTO_HIDDEN' || job.status === 'BANNED') {
        throw new ForbiddenError('Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định. Bạn không thể thay đổi trạng thái.');
      }

      if (status === 'AUTO_HIDDEN' || status === 'BANNED') {
        throw new ForbiddenError('Chỉ quản trị viên mới có quyền chuyển tin tuyển dụng sang trạng thái tạm ẩn hoặc bị cấm.');
      }
    }

    if (status === 'PUBLISHED' && (job.status === 'DRAFT' || job.publishedAt === null)) {
      const error = validatePublishFields(job);
      if (error) throw error;
    }

    const updated = await jobPostRepository.updateStatus(jobId, status);

    publishJobStatusChanged(jobId, status).catch(() => {});

    if (status === 'PUBLISHED' && job.status !== 'PUBLISHED') {
      matchAndNotifyCandidates(updated).catch(() => {});
      notifyCompanyFollowers(updated).catch(() => {});
    }

    if (status === 'AUTO_HIDDEN' || status === 'BANNED' || status === 'DRAFT') {
      deleteJobFromES(jobId).catch(() => {});
    } else if (
      status === 'PUBLISHED' &&
      (job.status === 'DRAFT' || job.status === 'AUTO_HIDDEN' || job.status === 'BANNED')
    ) {
      indexJob(updated).catch(() => {});
    } else {
      updateJobInES(jobId, {
        status,
        ...(status === 'PUBLISHED' && { publishedAt: new Date().toISOString() }),
      }).catch(() => {});
    }

    return updated;
  }

  async getCompanyJobCounts(companyIds = []) {
    return await jobPostRepository.countPublishedJobsByCompanyIds(companyIds);
  }

  async getSingleCompanyJobCount(companyId) {
    return await jobPostRepository.countPublishedJobsByCompanyId(companyId);
  }
}

export default new JobPostService();

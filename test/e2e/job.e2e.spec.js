import { test, expect } from '@playwright/test';

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const OCC_BACKEND = '33333333-3333-4333-8333-333333333301';
const OCC_FRONTEND = '33333333-3333-4333-8333-333333333302';
const OCC_DEVOPS = '33333333-3333-4333-8333-333333333303';

const COMP_TECH = '88888888-8888-4888-8888-888888888801';
const COMP_FINTECH = '88888888-8888-4888-8888-888888888802';
const COMP_CLOUD = '88888888-8888-4888-8888-888888888803';

const OCCUPATIONS = [
  { occupationId: OCC_BACKEND, occupationName: 'Backend & Hệ thống' },
  { occupationId: OCC_FRONTEND, occupationName: 'Frontend & Mobile' },
  { occupationId: OCC_DEVOPS, occupationName: 'DevOps & Cloud' },
];

const COMPANIES = {
  [COMP_TECH]: {
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    industry: 'Công nghệ thông tin',
    description: 'Doanh nghiệp phát triển nền tảng SaaS và hệ thống phân tán cho thị trường Đông Nam Á.',
    address: 'Tầng 12, Tòa nhà Lotte, Ba Đình, Hà Nội',
    activeJobsCount: 6,
    verificationStatus: 'APPROVED',
  },
  [COMP_FINTECH]: {
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    industry: 'Tài chính - Ngân hàng số',
    description: 'Phát triển ví điện tử và cổng thanh toán thời gian thực đạt chuẩn PCI-DSS.',
    address: 'Quận 1, TP. Hồ Chí Minh',
    activeJobsCount: 4,
    verificationStatus: 'APPROVED',
  },
  [COMP_CLOUD]: {
    companyId: COMP_CLOUD,
    companyName: 'CloudScale Vietnam',
    industry: 'Điện toán đám mây',
    description: 'Tư vấn kiến trúc Kubernetes, SRE và hạ tầng AWS/GCP quy mô lớn.',
    address: 'Hải Châu, Đà Nẵng',
    activeJobsCount: 2,
    verificationStatus: 'APPROVED',
  },
};

const makeJob = (overrides) => ({
  status: 'PUBLISHED',
  educationLevel: 'UNIVERSITY',
  vacancies: 2,
  workingHours: 'Thứ 2 - Thứ 6 (08:30 - 17:30)',
  benefits: '- Thưởng tháng 13 và thưởng hiệu suất quý\n- Bảo hiểm sức khỏe cao cấp cho nhân viên',
  requirements: '- Thành thạo Git, code review và viết unit test\n- Tư duy giải quyết vấn đề tốt',
  description: 'Tham gia thiết kế và phát triển sản phẩm công nghệ lõi cùng đội ngũ kỹ sư giàu kinh nghiệm.',
  publishedAt: '2026-12-15T08:00:00.000Z',
  deadline: '2027-03-30T00:00:00.000Z',
  ...overrides,
});

const PUBLISHED_JOBS = [
  makeJob({
    jobId: '11111111-1111-4111-8111-111111111101',
    title: 'Senior Backend Node.js Developer',
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    province: 'Hà Nội',
    address: 'Tầng 12, Ba Đình, Hà Nội',
    salaryType: 'RANGE',
    salaryMin: 30000000,
    salaryMax: 45000000,
    experienceMin: 3,
    experienceMax: 5,
    jobLevel: 'SENIOR',
    workMode: 'REMOTE',
    employmentType: 'FULL_TIME',
    occupationId: OCC_BACKEND,
    industry: 'Backend & Hệ thống',
    skills: ['Node.js', 'PostgreSQL', 'RabbitMQ', 'Elasticsearch'],
    description: 'Xây dựng hệ thống microservices hiệu năng cao bằng Node.js, PostgreSQL và Elasticsearch.',
    requirements: '- Tối thiểu 3 năm kinh nghiệm Node.js\n- Kinh nghiệm thiết kế kiến trúc microservices',
    publishedAt: '2026-12-20T09:00:00.000Z',
    deadline: '2027-02-15T00:00:00.000Z',
    vacancies: 3,
  }),
  makeJob({
    jobId: '11111111-1111-4111-8111-111111111102',
    title: 'ReactJS Frontend Engineer',
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    province: 'TP. Hồ Chí Minh',
    address: 'Quận 1, TP. Hồ Chí Minh',
    salaryType: 'RANGE',
    salaryMin: 18000000,
    salaryMax: 24000000,
    experienceMin: 1,
    experienceMax: 3,
    jobLevel: 'JUNIOR',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    occupationId: OCC_FRONTEND,
    industry: 'Frontend & Mobile',
    skills: ['ReactJS', 'TypeScript', 'Tailwind CSS'],
    description: 'Phát triển giao diện ví điện tử hiện đại với ReactJS, TypeScript và tối ưu Web Vitals.',
    publishedAt: '2026-12-19T08:00:00.000Z',
    deadline: '2027-01-25T00:00:00.000Z',
  }),
  makeJob({
    jobId: '11111111-1111-4111-8111-111111111103',
    title: 'DevOps Kubernetes Engineer',
    companyId: COMP_CLOUD,
    companyName: 'CloudScale Vietnam',
    province: 'Đà Nẵng',
    address: 'Hải Châu, Đà Nẵng',
    salaryType: 'RANGE',
    salaryMin: 35000000,
    salaryMax: 55000000,
    experienceMin: 5,
    experienceMax: 8,
    jobLevel: 'LEAD',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    occupationId: OCC_DEVOPS,
    industry: 'DevOps & Cloud',
    skills: ['Kubernetes', 'Docker', 'AWS', 'Terraform'],
    description: 'Vận hành cụm Kubernetes đa vùng, tự động hóa CI/CD và giám sát Prometheus.',
    publishedAt: '2026-12-18T08:00:00.000Z',
    deadline: '2027-01-10T00:00:00.000Z',
  }),
  makeJob({
    jobId: '11111111-1111-4111-8111-111111111104',
    title: 'Thực tập sinh Lập trình viên Frontend',
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    province: 'TP. Hồ Chí Minh',
    address: 'Quận 3, TP. Hồ Chí Minh',
    salaryType: 'RANGE',
    salaryMin: 5000000,
    salaryMax: 8000000,
    experienceMin: 0,
    experienceMax: 0,
    jobLevel: 'INTERN',
    workMode: 'ONSITE',
    employmentType: 'INTERNSHIP',
    occupationId: OCC_FRONTEND,
    industry: 'Frontend & Mobile',
    skills: ['JavaScript', 'ReactJS', 'HTML/CSS'],
    description: 'Chương trình thực tập có mentor 1-1 cho sinh viên năm cuối ngành CNTT.',
    publishedAt: '2026-12-17T08:00:00.000Z',
    deadline: '2027-04-01T00:00:00.000Z',
  }),
  makeJob({
    jobId: '11111111-1111-4111-8111-111111111105',
    title: 'Engineering Manager (Hệ thống lõi)',
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    province: 'Hà Nội',
    address: 'Cầu Giấy, Hà Nội',
    salaryType: 'NEGOTIABLE',
    salaryMin: null,
    salaryMax: null,
    experienceMin: 6,
    experienceMax: 10,
    jobLevel: 'MANAGER',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    occupationId: OCC_BACKEND,
    industry: 'Backend & Hệ thống',
    skills: ['System Design', 'Golang', 'Leadership'],
    description: 'Quản lý đội ngũ kỹ thuật 20 người và định hướng kiến trúc hệ thống phân tán.',
    publishedAt: '2026-12-16T08:00:00.000Z',
    deadline: '2027-05-01T00:00:00.000Z',
  }),
  ...Array.from({ length: 7 }, (_, i) =>
    makeJob({
      jobId: `11111111-1111-4111-8111-11111111111${i}`,
      title: `Java Spring Boot Developer #${i + 1}`,
      companyId: COMP_TECH,
      companyName: 'TechNova Solutions',
      province: 'Hà Nội',
      address: 'Đống Đa, Hà Nội',
      salaryType: 'RANGE',
      salaryMin: 15000000,
      salaryMax: 22000000,
      experienceMin: 2,
      experienceMax: 4,
      jobLevel: 'MIDDLE',
      workMode: 'ONSITE',
      employmentType: 'FULL_TIME',
      occupationId: OCC_BACKEND,
      industry: 'Backend & Hệ thống',
      skills: ['Java', 'Spring Boot', 'MySQL'],
      publishedAt: `2026-12-0${i + 1}T08:00:00.000Z`,
      deadline: `2027-06-0${i + 1}T00:00:00.000Z`,
    })
  ),
];

const SPECIAL_STATUS_JOBS = {
  '11111111-1111-4111-8111-111111111198': makeJob({
    jobId: '11111111-1111-4111-8111-111111111198',
    title: 'Tin tuyển dụng đang bị tạm ẩn',
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    province: 'Hà Nội',
    salaryType: 'RANGE',
    salaryMin: 20000000,
    salaryMax: 30000000,
    jobLevel: 'SENIOR',
    workMode: 'REMOTE',
    employmentType: 'FULL_TIME',
    status: 'AUTO_HIDDEN',
  }),
  '11111111-1111-4111-8111-111111111199': makeJob({
    jobId: '11111111-1111-4111-8111-111111111199',
    title: 'Tin tuyển dụng bản nháp chưa công khai',
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    province: 'TP. Hồ Chí Minh',
    salaryType: 'NEGOTIABLE',
    jobLevel: 'MIDDLE',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    status: 'DRAFT',
  }),
};

const normalizeVi = (str = '') =>
  String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();

const levenshtein = (a, b) => {
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
};

const fuzzyTokenMatch = (token, haystackWords) => {
  const cleanToken = token.replace(/[^a-z0-9]/g, '');
  if (!cleanToken) return false;
  if (cleanToken.length <= 2) return haystackWords.some((w) => w.includes(cleanToken));
  const maxDist = cleanToken.length <= 5 ? 1 : 2;
  return haystackWords.some((word) => {
    const cleanWord = word.replace(/[^a-z0-9]/g, '');
    if (!cleanWord) return false;
    if (cleanWord.includes(cleanToken)) return true;
    if (Math.abs(cleanWord.length - cleanToken.length) > maxDist) return false;
    return levenshtein(cleanToken, cleanWord) <= maxDist;
  });
};

const parseMockNaturalQuery = (rawKeyword) => {
  let clean = normalizeVi(rawKeyword);
  const extracted = {};

  if (clean.includes('remote')) {
    extracted.workMode = 'REMOTE';
    clean = clean.replace(/\bremote\b/g, '');
  }
  if (clean.includes('ha noi')) {
    extracted.province = 'Hà Nội';
    clean = clean.replace(/ha noi/g, '');
  }
  if (clean.includes('senior')) {
    extracted.jobLevel = 'SENIOR';
    clean = clean.replace(/\bsenior\b/g, '');
  }
  const salaryMatch = clean.match(/luong\s*(tren|tu)\s*(\d+)\s*trieu/);
  if (salaryMatch) {
    extracted.minSalary = Number(salaryMatch[2]) * 1000000;
    clean = clean.replace(salaryMatch[0], '');
  }

  return {
    cleanKeyword: clean.replace(/\s+/g, ' ').trim(),
    extracted,
  };
};

async function setupJobMockApi(page, { authenticated = false } = {}) {
  const state = {
    savedIds: new Set(),
    reportedIds: new Set(),
    capturedJobQueries: [],
    capturedAutocompleteQueries: [],
    capturedReports: [],
  };

  if (authenticated) {
    await page.addInitScript((userId) => {
      localStorage.setItem('accessToken', 'mock-e2e-access-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: userId,
          userId,
          email: 'candidate@jobloria.vn',
          fullName: 'Nguyễn Minh Quân',
          role: 'JOB_SEEKER',
        })
      );
      localStorage.removeItem('saved_jobs_ids');
      localStorage.removeItem('reported_job_ids');
    }, USER_ID);
  } else {
    await page.addInitScript(() => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      localStorage.removeItem('saved_jobs_ids');
      localStorage.removeItem('reported_job_ids');
    });
  }

  await page.route('**/socket.io/**', (route) => route.abort());

  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname.replace(/^\/api\/v1/, '');
    const method = req.method();

    const ok = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data }),
      });

    if (pathname === '/occupations' && method === 'GET') {
      return ok(OCCUPATIONS);
    }

    if (pathname === '/companies' && method === 'GET') {
      return ok(Object.values(COMPANIES));
    }

    if (pathname.startsWith('/companies/') && method === 'GET') {
      const compId = pathname.split('/')[2];
      const comp = COMPANIES[compId];
      if (!comp) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ status: 'error', message: 'Not found' }) });
      }
      return ok(comp);
    }

    if (pathname === '/jobs/autocomplete' && method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim();
      const limit = Number(url.searchParams.get('limit') || 6);
      state.capturedAutocompleteQueries.push({ q, limit });

      const normQ = normalizeVi(q);
      const suggestions = [];
      for (const job of PUBLISHED_JOBS) {
        const words = normalizeVi(`${job.title} ${job.skills.join(' ')} ${job.companyName}`).split(/\s+/);
        if (fuzzyTokenMatch(normQ, words)) {
          suggestions.push({
            text: job.title,
            type: 'job_title',
            jobId: job.jobId,
            companyName: job.companyName,
          });
        }
      }
      return ok(suggestions.slice(0, limit));
    }

    if (pathname === '/jobs' && method === 'GET') {
      const params = Object.fromEntries(url.searchParams.entries());
      state.capturedJobQueries.push(params);

      let results = [...PUBLISHED_JOBS];

      let keyword = params.keyword || '';
      let province = params.province || '';
      let jobLevel = params.jobLevel || '';
      let workMode = params.workMode || '';
      let employmentType = params.employmentType || '';
      let salaryType = params.salaryType || '';
      let minSalary = params.minSalary ? Number(params.minSalary) : null;
      let maxSalary = params.maxSalary ? Number(params.maxSalary) : null;
      const experienceMin = params.experienceMin !== undefined ? Number(params.experienceMin) : null;
      const experienceMax = params.experienceMax !== undefined ? Number(params.experienceMax) : null;
      const occupationId = params.occupationId || '';

      if (keyword.trim()) {
        const parsed = parseMockNaturalQuery(keyword);
        keyword = parsed.cleanKeyword;
        if (!province && parsed.extracted.province) province = parsed.extracted.province;
        if (!jobLevel && parsed.extracted.jobLevel) jobLevel = parsed.extracted.jobLevel;
        if (!workMode && parsed.extracted.workMode) workMode = parsed.extracted.workMode;
        if (minSalary === null && parsed.extracted.minSalary) minSalary = parsed.extracted.minSalary;
      }

      if (keyword) {
        const tokens = normalizeVi(keyword).split(/\s+/).filter(Boolean);
        results = results.filter((job) => {
          const fullText = normalizeVi(
            `${job.title} ${job.description} ${job.requirements} ${job.benefits} ${job.skills.join(' ')} ${job.companyName} ${job.industry} ${job.province}`
          );
          const words = fullText.split(/[^a-z0-9]+/).filter(Boolean);
          return tokens.every((tok) => fullText.includes(tok) || fuzzyTokenMatch(tok, words));
        });
      }

      if (province) {
        results = results.filter((j) => normalizeVi(j.province) === normalizeVi(province));
      }
      if (jobLevel) {
        results = results.filter((j) => j.jobLevel === jobLevel);
      }
      if (workMode) {
        results = results.filter((j) => j.workMode === workMode);
      }
      if (employmentType) {
        results = results.filter((j) => j.employmentType === employmentType);
      }
      if (occupationId) {
        results = results.filter((j) => j.occupationId === occupationId);
      }
      if (salaryType === 'NEGOTIABLE') {
        results = results.filter((j) => j.salaryType === 'NEGOTIABLE');
      } else if (minSalary !== null || maxSalary !== null) {
        results = results.filter((j) => {
          if (j.salaryType !== 'RANGE') return false;
          if (minSalary !== null && (j.salaryMax ?? 0) < minSalary) return false;
          if (maxSalary !== null && (j.salaryMin ?? Infinity) > maxSalary) return false;
          return true;
        });
      }
      if (experienceMin !== null || experienceMax !== null) {
        results = results.filter((j) => {
          const jMin = j.experienceMin ?? 0;
          const jMax = j.experienceMax ?? jMin;
          if (experienceMax === 0) return jMin === 0 && jMax === 0;
          if (experienceMin !== null && jMax < experienceMin) return false;
          if (experienceMax !== null && jMin > experienceMax) return false;
          return true;
        });
      }

      const sortBy = params.sortBy || 'publishedAt';
      const sortOrder = params.sortOrder === 'asc' ? 1 : -1;
      results.sort((a, b) => {
        if (sortBy === 'salaryMax') {
          return ((a.salaryMax ?? 0) - (b.salaryMax ?? 0)) * sortOrder;
        }
        if (sortBy === 'deadline') {
          return (new Date(a.deadline).getTime() - new Date(b.deadline).getTime()) * sortOrder;
        }
        return (new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()) * sortOrder;
      });

      const pageNum = Math.max(1, Number(params.page || 1));
      const limitNum = Math.max(1, Number(params.limit || 10));
      const start = (pageNum - 1) * limitNum;
      const paged = results.slice(start, start + limitNum);

      return ok({
        jobs: paged,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: results.length,
          totalPages: Math.max(1, Math.ceil(results.length / limitNum)),
        },
        source: 'elasticsearch',
      });
    }

    if (pathname.startsWith('/jobs/') && method === 'GET') {
      const jobId = pathname.split('/')[2];
      const found =
        PUBLISHED_JOBS.find((j) => j.jobId === jobId) || SPECIAL_STATUS_JOBS[jobId];
      if (!found) {
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: 'Không tìm thấy tin tuyển dụng' }),
        });
      }
      return ok({
        ...found,
        company: COMPANIES[found.companyId] || null,
      });
    }

    if (pathname.startsWith('/job-views/') && method === 'POST') {
      return ok({ recorded: true });
    }

    if (pathname === '/saved-jobs' && method === 'GET') {
      const items = [...state.savedIds].map((jid) => ({
        jobId: jid,
        jobPost: PUBLISHED_JOBS.find((j) => j.jobId === jid),
      }));
      return ok({ data: items, pagination: { total: items.length, page: 1, limit: 100, totalPages: 1 } });
    }

    if (pathname.startsWith('/saved-jobs/check/') && method === 'GET') {
      const jid = pathname.split('/')[3];
      return ok({ isSaved: state.savedIds.has(jid) });
    }

    if (pathname.startsWith('/saved-jobs/') && method === 'POST') {
      const jid = pathname.split('/')[2];
      state.savedIds.add(jid);
      return ok({ userId: USER_ID, jobId: jid }, 201);
    }

    if (pathname.startsWith('/saved-jobs/') && method === 'DELETE') {
      const jid = pathname.split('/')[2];
      state.savedIds.delete(jid);
      return ok(null);
    }

    if (pathname === '/job-reports' && method === 'POST') {
      const body = req.postDataJSON();
      state.capturedReports.push(body);
      state.reportedIds.add(body.jobId);
      return ok({ report: { reportId: 'rep-e2e-1', ...body } }, 201);
    }

    if (pathname.startsWith('/applications')) {
      if (pathname.includes('/check')) {
        return ok({ hasApplied: false });
      }
      return ok({ data: [], items: [] });
    }

    if (pathname.startsWith('/notifications')) {
      return ok({ notifications: [], unreadCount: 0 });
    }

    return ok({});
  });

  return state;
}

async function selectDropdownOption(page, dropdownAriaLabel, optionLabel) {
  await page.getByRole('button', { name: dropdownAriaLabel }).click();
  await page.getByRole('option', { name: optionLabel, exact: true }).click();
}

test.describe('Job Search E2E Flow', () => {
  test('E2E-JOB-01: Tải trang /jobs hiển thị danh sách, tổng số việc làm và phân trang', async ({ page }) => {
    await setupJobMockApi(page);

    await page.goto('/jobs');

    await expect(page.getByRole('heading', { name: 'Tìm việc làm công nghệ thông tin' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 12 việc làm CNTT')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText('Công ty đang tuyển')).toBeVisible();

    await page.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Java Spring Boot Developer #1' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toHaveCount(0);
  });

  test('E2E-JOB-02: Tìm kiếm toàn văn (tiêu đề, kỹ năng, mô tả, tên công ty và tiếng Việt không dấu)', async ({ page }) => {
    const state = await setupJobMockApi(page);
    await page.goto('/jobs');

    const searchInput = page.getByPlaceholder('Tìm kiếm vị trí, kỹ năng (React, Java, DevOps...), công ty...');
    const submitBtn = page.getByRole('button', { name: 'Tìm kiếm', exact: true });

    await searchInput.fill('microservices');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT')).toBeVisible();
    expect(state.capturedJobQueries.at(-1).keyword).toBe('microservices');

    await searchInput.fill('Kubernetes');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'DevOps Kubernetes Engineer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT')).toBeVisible();

    await searchInput.fill('FinTech Nova');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'ReactJS Frontend Engineer' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Thực tập sinh Lập trình viên Frontend' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 2 việc làm CNTT')).toBeVisible();

    await searchInput.fill('lap trinh vien');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'Thực tập sinh Lập trình viên Frontend' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT')).toBeVisible();
  });

  test('E2E-JOB-03: Tìm kiếm mờ (Fuzzy search) chịu lỗi chính tả vẫn trả về kết quả đúng', async ({ page }) => {
    await setupJobMockApi(page);
    await page.goto('/jobs');

    const searchInput = page.getByPlaceholder('Tìm kiếm vị trí, kỹ năng (React, Java, DevOps...), công ty...');
    const submitBtn = page.getByRole('button', { name: 'Tìm kiếm', exact: true });

    await searchInput.fill('ReatJS');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'ReactJS Frontend Engineer' })).toBeVisible();

    await searchInput.fill('Kubernetez');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: 'DevOps Kubernetes Engineer' })).toBeVisible();
  });

  test('E2E-JOB-04: Tìm kiếm ngôn ngữ tự nhiên (NLP query kết hợp cấp bậc, hình thức, địa điểm, mức lương)', async ({ page }) => {
    const state = await setupJobMockApi(page);
    await page.goto('/jobs');

    const searchInput = page.getByPlaceholder('Tìm kiếm vị trí, kỹ năng (React, Java, DevOps...), công ty...');
    await searchInput.fill('Senior Backend remote Hà Nội lương trên 25 triệu');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT')).toBeVisible();
    expect(state.capturedJobQueries.at(-1).keyword).toBe('Senior Backend remote Hà Nội lương trên 25 triệu');
  });

  test('E2E-JOB-05: Autocomplete gợi ý từ khóa sau khi gõ >= 2 ký tự và chọn gợi ý để tìm kiếm ngay', async ({ page }) => {
    const state = await setupJobMockApi(page);
    await page.goto('/jobs');

    const searchInput = page.getByPlaceholder('Tìm kiếm vị trí, kỹ năng (React, Java, DevOps...), công ty...');

    await searchInput.fill('R');
    await page.waitForTimeout(350);
    expect(state.capturedAutocompleteQueries).toHaveLength(0);

    await searchInput.fill('Reac');
    const suggestionBtn = page.locator('form').getByRole('button', { name: /ReactJS Frontend Engineer/ });
    await expect(suggestionBtn).toBeVisible();
    expect(state.capturedAutocompleteQueries.at(-1)).toEqual({ q: 'Reac', limit: 6 });

    await suggestionBtn.click();

    await expect(searchInput).toHaveValue('ReactJS Frontend Engineer');
    await expect(page.getByRole('heading', { name: 'ReactJS Frontend Engineer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT')).toBeVisible();
  });

  test('E2E-JOB-06: Kiểm tra đầy đủ tất cả bộ lọc (Địa điểm, Mức lương, Kinh nghiệm, Hình thức, Chuyên môn, Cấp bậc)', async ({ page }) => {
    const state = await setupJobMockApi(page);
    await page.goto('/jobs');

    await selectDropdownOption(page, 'Địa điểm', 'Đà Nẵng');
    await expect(page.getByRole('heading', { name: 'DevOps Kubernetes Engineer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT tại Đà Nẵng')).toBeVisible();
    expect(state.capturedJobQueries.at(-1).province).toBe('Đà Nẵng');

    await selectDropdownOption(page, 'Địa điểm', 'Tất cả địa điểm');
    await expect(page.getByText('Tìm thấy 12 việc làm CNTT')).toBeVisible();

    await selectDropdownOption(page, 'Mức lương', 'Thỏa thuận');
    await expect(page.getByRole('heading', { name: 'Engineering Manager (Hệ thống lõi)' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).salaryType).toBe('NEGOTIABLE');

    await selectDropdownOption(page, 'Mức lương', '25 – 50 triệu');
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1)).toMatchObject({
      salaryType: 'RANGE',
      minSalary: '25000000',
      maxSalary: '50000000',
    });

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();

    await selectDropdownOption(page, 'Kinh nghiệm', 'Chưa có kinh nghiệm');
    await expect(page.getByRole('heading', { name: 'Thực tập sinh Lập trình viên Frontend' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).experienceMax).toBe('0');

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();

    await selectDropdownOption(page, 'Hình thức', 'Remote / Từ xa');
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).workMode).toBe('REMOTE');

    await selectDropdownOption(page, 'Hình thức', 'Thực tập');
    await expect(page.getByRole('heading', { name: 'Thực tập sinh Lập trình viên Frontend' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).employmentType).toBe('INTERNSHIP');

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();

    await selectDropdownOption(page, 'Chuyên môn', 'DevOps & Cloud');
    await expect(page.getByRole('heading', { name: 'DevOps Kubernetes Engineer' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).occupationId).toBe(OCC_DEVOPS);

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();

    await selectDropdownOption(page, 'Cấp bậc', 'Thực tập sinh');
    await expect(page.getByRole('heading', { name: 'Thực tập sinh Lập trình viên Frontend' })).toBeVisible();
    expect(state.capturedJobQueries.at(-1).jobLevel).toBe('INTERN');
  });

  test('E2E-JOB-07: Kết hợp nhiều bộ lọc, sắp xếp và khôi phục từ trạng thái rỗng bằng Xóa tất cả bộ lọc', async ({ page }) => {
    const state = await setupJobMockApi(page);
    await page.goto('/jobs');

    await selectDropdownOption(page, 'Sắp xếp việc làm', 'Lương cao nhất');
    expect(state.capturedJobQueries.at(-1)).toMatchObject({ sortBy: 'salaryMax', sortOrder: 'desc' });
    await expect(page.locator('main h2').first()).toHaveText('DevOps Kubernetes Engineer');

    await selectDropdownOption(page, 'Sắp xếp việc làm', 'Hạn nộp gần nhất');
    expect(state.capturedJobQueries.at(-1)).toMatchObject({ sortBy: 'deadline', sortOrder: 'asc' });

    await selectDropdownOption(page, 'Địa điểm', 'Hà Nội');
    await selectDropdownOption(page, 'Hình thức', 'Remote / Từ xa');
    await selectDropdownOption(page, 'Cấp bậc', 'Chuyên viên');
    await expect(page.getByRole('heading', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText('Tìm thấy 1 việc làm CNTT tại Hà Nội')).toBeVisible();

    await selectDropdownOption(page, 'Mức lương', 'Dưới 10 triệu');
    await expect(page.getByText('Chưa có việc làm phù hợp với bộ lọc này')).toBeVisible();

    await page.getByRole('button', { name: 'Xóa tất cả bộ lọc' }).click();
    await expect(page.getByText('Tìm thấy 12 việc làm CNTT')).toBeVisible();
  });
});

test.describe('Job Detail Page E2E Flow', () => {
  test('E2E-JOB-08: Chuyển từ danh sách sang trang chi tiết và hiển thị đầy đủ thông tin việc làm, công ty, việc tương tự', async ({ page }) => {
    await setupJobMockApi(page);
    await page.goto('/jobs');

    await page.getByRole('heading', { name: 'Senior Backend Node.js Developer' }).click();
    await expect(page).toHaveURL(/\/jobs\/11111111-1111-4111-8111-111111111101/);

    await expect(page.getByRole('heading', { level: 1, name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText('30 – 45 triệu')).toBeVisible();
    await expect(page.getByText('Chuyên viên cao cấp (Senior)')).toBeVisible();
    await expect(page.getByText('3 – 5 năm')).toBeVisible();
    await expect(page.getByText('3 người')).toBeVisible();
    await expect(page.getByText('Node.js', { exact: true })).toBeVisible();
    await expect(page.getByText('Elasticsearch', { exact: true })).toBeVisible();
    await expect(page.getByText(/Xây dựng hệ thống microservices hiệu năng cao/)).toBeVisible();
    await expect(page.getByText(/Thưởng tháng 13 và thưởng hiệu suất quý/)).toBeVisible();
    await expect(page.getByText('Tầng 12, Ba Đình, Hà Nội')).toBeVisible();

    await expect(page.getByRole('heading', { name: 'TechNova Solutions' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Xem trang công ty/ })).toHaveAttribute('href', `/companies/${COMP_TECH}`);
    await expect(page.getByRole('heading', { name: 'Việc làm tương tự' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ứng tuyển ngay' })).toBeEnabled();
  });

  test('E2E-JOB-09: Lưu tin, bỏ lưu tin và chia sẻ liên kết trên trang chi tiết việc làm', async ({ page }) => {
    await setupJobMockApi(page, { authenticated: true });
    await page.goto('/jobs/11111111-1111-4111-8111-111111111101');

    const saveBtn = page.getByRole('button', { name: 'Lưu tin' });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();

    const savedBtn = page.getByRole('button', { name: 'Đã lưu' });
    await expect(savedBtn).toBeVisible();
    await savedBtn.click();
    await expect(page.getByRole('button', { name: 'Lưu tin' })).toBeVisible();

    const shareBtn = page.getByRole('button', { name: 'Chia sẻ' });
    await shareBtn.click();
    await expect(page.getByRole('button', { name: 'Đã chép' })).toBeVisible();
  });

  test('E2E-JOB-10: Gửi báo cáo tin tuyển dụng vi phạm qua ReportJobModal trên trang chi tiết', async ({ page }) => {
    const state = await setupJobMockApi(page, { authenticated: true });
    await page.goto('/jobs/11111111-1111-4111-8111-111111111101');

    await page.getByRole('button', { name: 'Báo cáo tin tuyển dụng vi phạm' }).click();
    await expect(page.getByRole('heading', { name: 'Báo cáo tin tuyển dụng' })).toBeVisible();

    await page.getByLabel(/Thông tin giả mạo/).check();
    await page.getByPlaceholder(/Công ty này nhắn tin yêu cầu nộp phí/).fill('Địa chỉ phỏng vấn không khớp với thông tin đăng tuyển.');
    await page.getByRole('button', { name: 'Gửi báo cáo vi phạm' }).click();

    await expect(page.getByRole('heading', { name: 'Báo cáo tin tuyển dụng' })).toHaveCount(0);
    await expect(page.getByText('Bạn đã gửi báo cáo cho tin này')).toBeVisible();
    expect(state.capturedReports).toEqual([
      {
        jobId: '11111111-1111-4111-8111-111111111101',
        reason: 'FAKE_INFORMATION',
        description: 'Địa chỉ phỏng vấn không khớp với thông tin đăng tuyển.',
      },
    ]);
  });

  test('E2E-JOB-11: Trang chi tiết xử lý đúng trạng thái AUTO_HIDDEN, DRAFT và tin không tồn tại (404)', async ({ page }) => {
    await setupJobMockApi(page);

    await page.goto('/jobs/11111111-1111-4111-8111-111111111198');
    await expect(page.getByText(/Tin tuyển dụng này đã hết hạn hoặc tạm dừng nhận hồ sơ/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã đóng tuyển dụng' })).toBeDisabled();

    await page.goto('/jobs/11111111-1111-4111-8111-111111111199');
    await expect(page.getByText(/Tin tuyển dụng này chưa phát hành công khai/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bản nháp' })).toBeDisabled();

    await page.goto('/jobs/99999999-9999-4999-8999-000000000000');
    await expect(page.getByText('Không tìm thấy tin tuyển dụng')).toBeVisible();
    await page.getByRole('button', { name: 'Xem việc làm khác' }).click();
    await expect(page).toHaveURL(/\/jobs$/);
  });
});

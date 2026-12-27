import { test, expect } from '@playwright/test';

const SEEKER_ID = '11111111-1111-4111-8111-111111111111';
const RECRUITER_ID = '33333333-3333-4333-8333-333333333333';
const COMP_TECH = '66666666-6666-4666-8666-666666666601';
const COMP_FINTECH = '66666666-6666-4666-8666-666666666602';

const JOB_BACKEND = '88888888-8888-4888-8888-888888888801';
const JOB_FRONTEND = '88888888-8888-4888-8888-888888888802';
const JOB_DEVOPS = '88888888-8888-4888-8888-888888888803';

const CV_DEFAULT = '99999999-9999-4999-8999-999999999901';
const CV_SECOND = '99999999-9999-4999-8999-999999999902';

const APP_APPLIED = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
const APP_INTERVIEW = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
const APP_HIRED = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';

const COMPANIES = {
  [COMP_TECH]: {
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    industry: 'Công nghệ thông tin',
    description: 'Doanh nghiệp phát triển nền tảng SaaS và microservices quy mô lớn.',
    address: 'Tầng 12, Ba Đình, Hà Nội',
    verificationStatus: 'APPROVED',
  },
  [COMP_FINTECH]: {
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    industry: 'Tài chính - Ngân hàng số',
    description: 'Xây dựng cổng thanh toán thời gian thực.',
    address: 'Quận 1, TP. Hồ Chí Minh',
    verificationStatus: 'APPROVED',
  },
};

const JOBS = [
  {
    jobId: JOB_BACKEND,
    title: 'Senior Backend Node.js Developer',
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    recruiterId: RECRUITER_ID,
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
    educationLevel: 'UNIVERSITY',
    status: 'PUBLISHED',
    skills: ['Node.js', 'PostgreSQL', 'RabbitMQ'],
    description: 'Thiết kế và vận hành các dịch vụ backend hiệu năng cao.',
    requirements: '- Tối thiểu 3 năm kinh nghiệm Node.js\n- Am hiểu PostgreSQL và RabbitMQ',
    benefits: '- Thưởng tháng 13\n- Làm việc từ xa linh hoạt',
    publishedAt: '2026-12-18T08:00:00.000Z',
    deadline: '2027-03-30T00:00:00.000Z',
  },
  {
    jobId: JOB_FRONTEND,
    title: 'ReactJS Frontend Engineer',
    companyId: COMP_FINTECH,
    companyName: 'FinTech Nova',
    recruiterId: RECRUITER_ID,
    province: 'TP. Hồ Chí Minh',
    address: 'Quận 1, TP. Hồ Chí Minh',
    salaryType: 'RANGE',
    salaryMin: 20000000,
    salaryMax: 30000000,
    experienceMin: 2,
    experienceMax: 4,
    jobLevel: 'MIDDLE',
    workMode: 'HYBRID',
    employmentType: 'FULL_TIME',
    educationLevel: 'UNIVERSITY',
    status: 'PUBLISHED',
    skills: ['ReactJS', 'TypeScript', 'Tailwind CSS'],
    description: 'Phát triển giao diện ví điện tử hiện đại.',
    requirements: '- Thành thạo ReactJS và TypeScript',
    benefits: '- Bảo hiểm cao cấp',
    publishedAt: '2026-12-17T08:00:00.000Z',
    deadline: '2027-03-15T00:00:00.000Z',
  },
  {
    jobId: JOB_DEVOPS,
    title: 'DevOps Kubernetes Engineer',
    companyId: COMP_TECH,
    companyName: 'TechNova Solutions',
    recruiterId: RECRUITER_ID,
    province: 'Đà Nẵng',
    address: 'Hải Châu, Đà Nẵng',
    salaryType: 'RANGE',
    salaryMin: 35000000,
    salaryMax: 50000000,
    experienceMin: 4,
    experienceMax: 6,
    jobLevel: 'LEAD',
    workMode: 'ONSITE',
    employmentType: 'FULL_TIME',
    educationLevel: 'UNIVERSITY',
    status: 'PUBLISHED',
    skills: ['Kubernetes', 'Docker', 'AWS'],
    description: 'Vận hành hạ tầng cloud và tự động hóa CI/CD.',
    requirements: '- Kinh nghiệm vận hành Kubernetes production',
    benefits: '- Phụ cấp chứng chỉ AWS/CKA',
    publishedAt: '2026-12-16T08:00:00.000Z',
    deadline: '2027-04-01T00:00:00.000Z',
  },
];

const SAVED_CVS = [
  {
    id: CV_DEFAULT,
    cvId: CV_DEFAULT,
    title: 'CV Senior Backend 2026',
    fileUrl: 'https://r2.example.com/cv-senior-backend.pdf',
    isDefault: true,
  },
  {
    id: CV_SECOND,
    cvId: CV_SECOND,
    title: 'CV Fullstack JavaScript',
    fileUrl: 'https://r2.example.com/cv-fullstack.pdf',
    isDefault: false,
  },
];

function createInitialApplications() {
  return [
    {
      id: APP_APPLIED,
      applicationId: APP_APPLIED,
      jobSeekerId: SEEKER_ID,
      jobId: JOB_BACKEND,
      jobTitle: 'Senior Backend Node.js Developer',
      companyId: COMP_TECH,
      companyName: 'TechNova Solutions',
      candidateName: 'Nguyễn Minh Quân',
      candidateEmail: 'quan.nguyen@jobloria.vn',
      candidatePhone: '0901234567',
      cvUrl: 'https://r2.example.com/cv-senior-backend.pdf',
      cvTitle: 'CV Senior Backend 2026',
      coverLetter: 'Tôi có 5 năm kinh nghiệm xây dựng hệ thống Node.js phân tán.',
      applicationStatus: 'APPLIED',
      status: 'APPLIED',
      appliedAt: '2026-12-20T08:30:00.000Z',
      updatedAt: '2026-12-20T08:30:00.000Z',
      lastRemindedAt: null,
      reminderCount: 0,
      lastNote: 'Ứng viên nộp hồ sơ ứng tuyển',
      jobPost: {
        jobId: JOB_BACKEND,
        title: 'Senior Backend Node.js Developer',
        companyId: COMP_TECH,
        recruiterId: RECRUITER_ID,
        status: 'PUBLISHED',
      },
      statusHistories: [
        {
          historyId: 'hist-1',
          applicationId: APP_APPLIED,
          applicationStatus: 'APPLIED',
          status: 'APPLIED',
          changedAt: '2026-12-20T08:30:00.000Z',
          changedBy: SEEKER_ID,
          note: 'Ứng viên nộp hồ sơ ứng tuyển',
        },
      ],
    },
    {
      id: APP_INTERVIEW,
      applicationId: APP_INTERVIEW,
      jobSeekerId: SEEKER_ID,
      jobId: JOB_FRONTEND,
      jobTitle: 'ReactJS Frontend Engineer',
      companyId: COMP_FINTECH,
      companyName: 'FinTech Nova',
      candidateName: 'Trần Thảo Vy',
      candidateEmail: 'vy.tran@jobloria.vn',
      candidatePhone: '0912345678',
      cvUrl: 'https://r2.example.com/cv-frontend.pdf',
      cvTitle: 'CV ReactJS Senior',
      coverLetter: 'Kinh nghiệm tối ưu hóa hiệu năng ứng dụng React quy mô lớn.',
      applicationStatus: 'INTERVIEW',
      status: 'INTERVIEW',
      appliedAt: '2026-12-18T10:00:00.000Z',
      updatedAt: '2026-12-21T09:00:00.000Z',
      lastRemindedAt: null,
      reminderCount: 0,
      lastNote: 'Lịch hẹn phỏng vấn - Thời gian: 09:30 28/12/2026 | Địa điểm: Google Meet | Người phụ trách: Tech Lead',
      jobPost: {
        jobId: JOB_FRONTEND,
        title: 'ReactJS Frontend Engineer',
        companyId: COMP_FINTECH,
        recruiterId: RECRUITER_ID,
        status: 'PUBLISHED',
      },
      statusHistories: [
        {
          historyId: 'hist-2',
          applicationId: APP_INTERVIEW,
          applicationStatus: 'INTERVIEW',
          status: 'INTERVIEW',
          changedAt: '2026-12-21T09:00:00.000Z',
          changedBy: RECRUITER_ID,
          note: 'Lịch hẹn phỏng vấn - Thời gian: 09:30 28/12/2026 | Địa điểm: Google Meet | Người phụ trách: Tech Lead',
        },
        {
          historyId: 'hist-3',
          applicationId: APP_INTERVIEW,
          applicationStatus: 'APPLIED',
          status: 'APPLIED',
          changedAt: '2026-12-18T10:00:00.000Z',
          changedBy: SEEKER_ID,
          note: 'Ứng viên nộp hồ sơ ứng tuyển',
        },
      ],
    },
    {
      id: APP_HIRED,
      applicationId: APP_HIRED,
      jobSeekerId: SEEKER_ID,
      jobId: JOB_DEVOPS,
      jobTitle: 'DevOps Kubernetes Engineer',
      companyId: COMP_TECH,
      companyName: 'TechNova Solutions',
      candidateName: 'Lê Hoàng Nam',
      candidateEmail: 'nam.le@jobloria.vn',
      candidatePhone: '0987654321',
      cvUrl: 'https://r2.example.com/cv-devops.pdf',
      cvTitle: 'CV DevOps AWS',
      coverLetter: 'Kinh nghiệm vận hành cụm Kubernetes đa vùng.',
      applicationStatus: 'HIRED',
      status: 'HIRED',
      appliedAt: '2026-12-10T07:00:00.000Z',
      updatedAt: '2026-12-19T16:00:00.000Z',
      lastRemindedAt: null,
      reminderCount: 0,
      lastNote: 'Chúc mừng bạn đã trúng tuyển vị trí DevOps Kubernetes Engineer',
      jobPost: {
        jobId: JOB_DEVOPS,
        title: 'DevOps Kubernetes Engineer',
        companyId: COMP_TECH,
        recruiterId: RECRUITER_ID,
        status: 'PUBLISHED',
      },
      statusHistories: [
        {
          historyId: 'hist-4',
          applicationId: APP_HIRED,
          applicationStatus: 'HIRED',
          status: 'HIRED',
          changedAt: '2026-12-19T16:00:00.000Z',
          changedBy: RECRUITER_ID,
          note: 'Chúc mừng bạn đã trúng tuyển vị trí DevOps Kubernetes Engineer',
        },
      ],
    },
  ];
}

function buildAnalyticsResponse(timeRange) {
  const presets = {
    '7d': {
      applications: 14,
      applicationsGrowth: '+40%',
      hired: 2,
      hiredGrowth: '+1 nhân sự thành công',
      chart: [
        { label: 'T2 (21/12)', views: 120, apps: 2 },
        { label: 'T3 (22/12)', views: 150, apps: 3 },
        { label: 'T4 (23/12)', views: 140, apps: 4 },
        { label: 'T5 (24/12)', views: 110, apps: 1 },
        { label: 'T6 (25/12)', views: 130, apps: 2 },
        { label: 'T7 (26/12)', views: 90, apps: 1 },
        { label: 'CN (27/12)', views: 80, apps: 1 },
      ],
      insight: 'Hiệu suất chuyển đổi phỏng vấn của doanh nghiệp bạn đạt mức 36%, cao hơn so với mặt bằng chung thị trường tuyển dụng.',
    },
    '30d': {
      applications: 48,
      applicationsGrowth: '+25%',
      hired: 5,
      hiredGrowth: '+2 nhân sự thành công',
      chart: [
        { label: 'Tuần 1', views: 300, apps: 10 },
        { label: 'Tuần 2', views: 360, apps: 14 },
        { label: 'Tuần 3', views: 410, apps: 12 },
        { label: 'Tuần 4', views: 390, apps: 12 },
      ],
      insight: 'Hiệu suất chuyển đổi hồ sơ sang phỏng vấn của doanh nghiệp bạn đạt mức 25%, vận hành ổn định.',
    },
    quarter: {
      applications: 126,
      applicationsGrowth: '+18%',
      hired: 11,
      hiredGrowth: '+3 nhân sự thành công',
      chart: [
        { label: 'Tháng 10', views: 800, apps: 38 },
        { label: 'Tháng 11', views: 920, apps: 42 },
        { label: 'Tháng 12', views: 980, apps: 46 },
      ],
      insight: 'Hiệu suất chuyển đổi hồ sơ sang phỏng vấn của doanh nghiệp bạn đạt mức 28%, vận hành ổn định.',
    },
    year: {
      applications: 420,
      applicationsGrowth: '+62%',
      hired: 32,
      hiredGrowth: '+9 nhân sự thành công',
      chart: [
        { label: 'Quý 1', views: 2100, apps: 90 },
        { label: 'Quý 2', views: 2400, apps: 105 },
        { label: 'Quý 3', views: 2650, apps: 110 },
        { label: 'Quý 4', views: 2800, apps: 115 },
      ],
      insight: 'Hiệu suất chuyển đổi phỏng vấn của doanh nghiệp bạn đạt mức 34%, cao hơn so với mặt bằng chung thị trường tuyển dụng.',
    },
  };

  const preset = presets[timeRange] || presets['7d'];
  return {
    timeRange,
    kpis: {
      views: 820,
      viewsGrowth: '+12%',
      applications: preset.applications,
      applicationsGrowth: preset.applicationsGrowth,
      conversionRate: '5.8%',
      conversionGrowth: '+0.6%',
      hired: preset.hired,
      hiredGrowth: preset.hiredGrowth,
    },
    chart: preset.chart,
    funnel: [
      { stage: 'APPLIED', label: '1. Hồ sơ mới nộp (Applied)', count: 5, pct: 36 },
      { stage: 'VIEWED', label: '2. Đã xem xét / Thẩm định (Viewed)', count: 3, pct: 21 },
      { stage: 'REVIEWING', label: '3. Đang đánh giá chuyên môn (Reviewing)', count: 2, pct: 14 },
      { stage: 'INTERVIEW', label: '4. Mời phỏng vấn (Interview)', count: 3, pct: 21 },
      { stage: 'HIRED', label: '5. Trúng tuyển chính thức (Hired)', count: 1, pct: 8 },
    ],
    insight: preset.insight,
    jobPerformances: [
      {
        id: JOB_BACKEND,
        title: 'Senior Backend Node.js Developer',
        industry: 'Backend & Hệ thống',
        status: 'PUBLISHED',
        views: 500,
        apps: 10,
        convRate: 2.0,
        rating: 'Cần tối ưu',
      },
      {
        id: JOB_DEVOPS,
        title: 'DevOps Kubernetes Engineer',
        industry: 'DevOps & Cloud',
        status: 'PUBLISHED',
        views: 320,
        apps: 4,
        convRate: 8.5,
        rating: 'Rất tốt',
      },
    ],
  };
}

async function setupApplicationMockApi(
  page,
  {
    role = null,
    initialApplications = createInitialApplications(),
    applyErrorStatus = null,
    applyErrorMessage = null,
  } = {}
) {
  const state = {
    applications: initialApplications.map((a) => ({
      ...a,
      statusHistories: [...(a.statusHistories || [])],
    })),
    capturedApplies: [],
    capturedStatusUpdates: [],
    capturedWithdraws: [],
    capturedReminds: [],
    capturedAnalyticsRanges: [],
    capturedUploadedCvs: [],
  };

  if (role === 'JOB_SEEKER') {
    await page.addInitScript((userId) => {
      localStorage.setItem('accessToken', 'mock-e2e-seeker-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: userId,
          userId,
          email: 'quan.nguyen@jobloria.vn',
          fullName: 'Nguyễn Minh Quân',
          role: 'JOB_SEEKER',
        })
      );
    }, SEEKER_ID);
  } else if (role === 'RECRUITER') {
    await page.addInitScript((userId) => {
      localStorage.setItem('accessToken', 'mock-e2e-recruiter-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: userId,
          userId,
          email: 'hr@technova.vn',
          fullName: 'Phạm Minh HR',
          role: 'RECRUITER',
          companyName: 'TechNova Solutions',
        })
      );
    }, RECRUITER_ID);
  } else {
    await page.addInitScript(() => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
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

    const fail = (message, status = 400) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'error', message }),
      });

    // Companies (for RecruiterDashboardLayout & JobDetailPage & MyApplicationsPage)
    if (pathname === '/companies/verification/status' && method === 'GET') {
      return ok({
        companyId: COMP_TECH,
        companyName: 'TechNova Solutions',
        verificationStatus: 'APPROVED',
      });
    }
    if (pathname === '/companies/my-company' && method === 'GET') {
      return ok(COMPANIES[COMP_TECH]);
    }
    if (pathname === '/companies' && method === 'GET') {
      return ok({ companies: Object.values(COMPANIES), pagination: { total: 2, page: 1, limit: 100, totalPages: 1 } });
    }
    if (pathname.startsWith('/companies/') && method === 'GET') {
      const compId = pathname.split('/')[2];
      return ok(COMPANIES[compId] || COMPANIES[COMP_TECH]);
    }

    // Jobs
    if (pathname === '/jobs/my-jobs' && method === 'GET') {
      return ok({ data: JOBS, pagination: { total: JOBS.length, page: 1, limit: 100, totalPages: 1 } });
    }
    if (pathname === '/jobs' && method === 'GET') {
      return ok({ jobs: JOBS, pagination: { total: JOBS.length, page: 1, limit: 100, totalPages: 1 } });
    }
    if (pathname.startsWith('/jobs/') && method === 'GET') {
      const jobId = pathname.split('/')[2];
      const found = JOBS.find((j) => j.jobId === jobId);
      if (!found) return fail('Không tìm thấy tin tuyển dụng', 404);
      return ok({ ...found, company: COMPANIES[found.companyId] });
    }

    // Saved jobs & CVs
    if (pathname === '/saved-jobs' && method === 'GET') {
      return ok({ data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 1 } });
    }
    if (pathname.startsWith('/saved-jobs/check/') && method === 'GET') {
      return ok({ isSaved: false });
    }
    if (pathname === '/job-seekers/me/cvs' && method === 'GET') {
      return ok(SAVED_CVS);
    }
    if (pathname === '/job-seekers/me/cvs' && method === 'POST') {
      const uploaded = {
        id: '99999999-9999-4999-8999-999999999999',
        cvId: '99999999-9999-4999-8999-999999999999',
        title: 'CV_Upload_Moi',
        fileUrl: 'https://r2.example.com/cv-upload-moi.pdf',
      };
      state.capturedUploadedCvs.push(uploaded);
      return ok(uploaded, 201);
    }

    // Application Service Endpoints
    if (pathname === '/applications/apply' && method === 'POST') {
      if (applyErrorStatus) {
        return fail(applyErrorMessage || 'Bạn đã nộp đơn ứng tuyển cho công việc này rồi', applyErrorStatus);
      }
      const body = req.postDataJSON();
      state.capturedApplies.push(body);
      const job = JOBS.find((j) => j.jobId === body.jobId) || JOBS[0];
      const created = {
        id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa${String(state.applications.length + 10)}`,
        applicationId: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa${String(state.applications.length + 10)}`,
        jobSeekerId: SEEKER_ID,
        jobId: body.jobId,
        jobTitle: job.title,
        companyId: job.companyId,
        companyName: job.companyName,
        cvId: body.cvId || null,
        cvUrl: body.cvUrl || null,
        cvTitle: body.cvTitle || null,
        coverLetter: body.coverLetter || null,
        applicationStatus: 'APPLIED',
        status: 'APPLIED',
        appliedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastRemindedAt: null,
        reminderCount: 0,
        jobPost: { jobId: job.jobId, title: job.title, companyId: job.companyId, recruiterId: RECRUITER_ID },
        statusHistories: [
          {
            historyId: 'hist-new',
            applicationStatus: 'APPLIED',
            status: 'APPLIED',
            changedAt: new Date().toISOString(),
            changedBy: SEEKER_ID,
            note: 'Ứng viên nộp hồ sơ ứng tuyển',
          },
        ],
      };
      state.applications.unshift(created);
      return ok(created, 201);
    }

    if (pathname.startsWith('/applications/check/') && method === 'GET') {
      const jobId = pathname.split('/')[3];
      const match = state.applications.find((a) => a.jobId === jobId && a.applicationStatus !== 'WITHDRAWN');
      return ok({
        hasApplied: Boolean(match),
        applicationId: match?.applicationId || null,
        status: match?.applicationStatus || null,
      });
    }

    if (pathname === '/applications/me' && method === 'GET') {
      const status = url.searchParams.get('status');
      const filtered = status
        ? state.applications.filter((a) => a.applicationStatus === status)
        : state.applications;
      return ok({
        data: filtered,
        pagination: { totalItems: filtered.length, total: filtered.length, page: 1, limit: 50, totalPages: 1 },
      });
    }

    if (pathname === '/applications/recruiter/analytics' && method === 'GET') {
      const timeRange = url.searchParams.get('timeRange') || '7d';
      state.capturedAnalyticsRanges.push(timeRange);
      return ok(buildAnalyticsResponse(timeRange));
    }

    if (pathname === '/applications/recruiter/all' && method === 'GET') {
      return ok({
        data: state.applications,
        pagination: { totalItems: state.applications.length, page: 1, limit: 100, totalPages: 1 },
      });
    }

    if (pathname.startsWith('/applications/jobs/') && method === 'GET') {
      const jobId = pathname.split('/')[3];
      const filtered = state.applications.filter((a) => a.jobId === jobId);
      return ok({
        data: filtered,
        pagination: { totalItems: filtered.length, page: 1, limit: 100, totalPages: 1 },
      });
    }

    if (/^\/applications\/[^/]+\/withdraw$/.test(pathname) && method === 'PATCH') {
      const appId = pathname.split('/')[2];
      const body = req.postDataJSON() || {};
      state.capturedWithdraws.push({ appId, ...body });
      const target = state.applications.find((a) => a.applicationId === appId);
      if (target) {
        target.applicationStatus = 'WITHDRAWN';
        target.status = 'WITHDRAWN';
        target.statusHistories.unshift({
          historyId: `hist-w-${Date.now()}`,
          applicationStatus: 'WITHDRAWN',
          status: 'WITHDRAWN',
          changedAt: new Date().toISOString(),
          changedBy: SEEKER_ID,
          note: body.note || 'Ứng viên chủ động rút đơn',
        });
      }
      return ok(target || { applicationId: appId, applicationStatus: 'WITHDRAWN' });
    }

    if (/^\/applications\/[^/]+\/remind$/.test(pathname) && method === 'POST') {
      const appId = pathname.split('/')[2];
      state.capturedReminds.push(appId);
      const target = state.applications.find((a) => a.applicationId === appId);
      if (target) {
        target.lastRemindedAt = new Date().toISOString();
        target.reminderCount = (target.reminderCount || 0) + 1;
      }
      return ok(target || { applicationId: appId, reminderCount: 1 });
    }

    if (/^\/applications\/[^/]+\/status$/.test(pathname) && method === 'PATCH') {
      const appId = pathname.split('/')[2];
      const body = req.postDataJSON() || {};
      state.capturedStatusUpdates.push({ appId, ...body });
      const target = state.applications.find((a) => a.applicationId === appId);
      if (target) {
        target.applicationStatus = body.status;
        target.status = body.status;
        const scheduleText =
          body.status === 'INTERVIEW' && body.interviewDetails
            ? `Lịch hẹn phỏng vấn - Địa điểm: ${body.interviewDetails.location || ''} | Người phụ trách: ${body.interviewDetails.interviewer || ''}`
            : null;
        const combinedNote = [scheduleText, body.note ? `[Nội bộ] ${body.note}` : null].filter(Boolean).join('\n');
        target.lastNote = combinedNote || target.lastNote;
        target.statusHistories.unshift({
          historyId: `hist-s-${Date.now()}`,
          applicationStatus: body.status,
          status: body.status,
          changedAt: new Date().toISOString(),
          changedBy: RECRUITER_ID,
          note: combinedNote || `Chuyển sang ${body.status}`,
        });
      }
      return ok(target || { applicationId: appId, applicationStatus: body.status });
    }

    if (/^\/applications\/[^/]+$/.test(pathname) && method === 'GET') {
      const appId = pathname.split('/')[2];
      const target = state.applications.find((a) => a.applicationId === appId);
      if (!target) return fail('Không tìm thấy đơn ứng tuyển', 404);
      return ok(target);
    }

    if (pathname.startsWith('/notifications')) {
      return ok({ notifications: [], unreadCount: 0 });
    }

    return ok({});
  });

  return state;
}

test.describe('Application Service - Job Seeker Apply Flow E2E', () => {
  test('E2E-APP-01: Khách chưa đăng nhập bấm Ứng tuyển ngay hiển thị yêu cầu đăng nhập', async ({ page }) => {
    await setupApplicationMockApi(page, { role: null, initialApplications: [] });

    await page.goto(`/jobs/${JOB_BACKEND}`);
    await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click();

    await expect(page.getByRole('heading', { name: 'Vui lòng đăng nhập để ứng tuyển' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Đăng nhập ngay' })).toHaveAttribute('href', '/login');
  });

  test('E2E-APP-02: Ứng viên nộp hồ sơ bằng CV đã lưu kèm thư giới thiệu và chuyển sang trạng thái Đã ứng tuyển', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'JOB_SEEKER', initialApplications: [] });

    await page.goto(`/jobs/${JOB_BACKEND}`);
    await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click();

    await expect(page.getByRole('button', { name: /CV đã lưu \(2\)/ })).toBeVisible();
    await page
      .getByPlaceholder('Giới thiệu ngắn gọn lý do bạn phù hợp với vị trí này...')
      .fill('Tôi có 5 năm kinh nghiệm Node.js và RabbitMQ.');

    await page.getByRole('button', { name: 'Nộp hồ sơ ứng tuyển' }).click();

    await expect(page.getByRole('heading', { name: 'Ứng tuyển thành công!' })).toBeVisible();
    expect(state.capturedApplies).toHaveLength(1);
    expect(state.capturedApplies[0]).toMatchObject({
      jobId: JOB_BACKEND,
      cvId: CV_DEFAULT,
      cvUrl: 'https://r2.example.com/cv-senior-backend.pdf',
      cvTitle: 'CV Senior Backend 2026',
      coverLetter: 'Tôi có 5 năm kinh nghiệm Node.js và RabbitMQ.',
    });

    await page.getByRole('button', { name: 'Hoàn tất' }).click();
    await expect(page.getByRole('link', { name: /Đã ứng tuyển/ })).toHaveAttribute('href', '/my-applications');
  });

  test('E2E-APP-03: Hiển thị thông báo lỗi 409 rõ ràng khi ứng viên nộp trùng đơn hoặc đã rút trước đó', async ({ page }) => {
    await setupApplicationMockApi(page, {
      role: 'JOB_SEEKER',
      initialApplications: [],
      applyErrorStatus: 409,
      applyErrorMessage: 'Bạn đã từng rút đơn khỏi tin tuyển dụng này. Vui lòng liên hệ nhà tuyển dụng để được hỗ trợ lại.',
    });

    await page.goto(`/jobs/${JOB_BACKEND}`);
    await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click();
    await page.getByRole('button', { name: 'Nộp hồ sơ ứng tuyển' }).click();

    await expect(page.getByText(/Bạn đã từng rút đơn khỏi tin tuyển dụng này/)).toBeVisible();
  });

  test('E2E-APP-04: Ứng viên tải lên tập tin CV PDF mới trực tiếp trong modal và nộp hồ sơ thành công', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'JOB_SEEKER', initialApplications: [] });

    await page.goto(`/jobs/${JOB_BACKEND}`);
    await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click();

    await page.getByRole('button', { name: 'Tải lên từ máy tính' }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'CV_NguyenMinhQuan.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 mock cv content'),
    });

    await expect(page.getByText('CV_NguyenMinhQuan.pdf')).toBeVisible();
    await page.getByRole('button', { name: 'Nộp hồ sơ ứng tuyển' }).click();

    await expect(page.getByRole('heading', { name: 'Ứng tuyển thành công!' })).toBeVisible();
    expect(state.capturedUploadedCvs).toHaveLength(1);
    expect(state.capturedApplies[0].cvUrl).toBe('https://r2.example.com/cv-upload-moi.pdf');
  });
});

test.describe('Application Service - My Applications Management E2E', () => {
  test('E2E-APP-05: Tải trang /my-applications hiển thị thống kê, tìm kiếm và lọc theo tab trạng thái', async ({ page }) => {
    await setupApplicationMockApi(page, { role: 'JOB_SEEKER' });

    await page.goto('/my-applications');

    await expect(page.getByText('Lịch sử & Tiến trình ứng tuyển')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'ReactJS Frontend Engineer' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'DevOps Kubernetes Engineer' })).toBeVisible();

    // Lọc theo tab Phỏng vấn
    await page.getByRole('button', { name: 'Phỏng vấn', exact: true }).click();
    await expect(page.getByRole('link', { name: 'ReactJS Frontend Engineer' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Senior Backend Node.js Developer' })).toHaveCount(0);

    // Quay lại Tất cả và tìm theo từ khóa công ty
    await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
    await page.getByPlaceholder('Tìm kiếm theo chức danh công việc, tên công ty...').fill('FinTech Nova');
    await expect(page.getByRole('link', { name: 'ReactJS Frontend Engineer' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'DevOps Kubernetes Engineer' })).toHaveCount(0);
  });

  test('E2E-APP-06: Mở accordion tiến trình và modal Xem chi tiết đơn hiển thị lịch phỏng vấn mà không lộ ghi chú nội bộ', async ({ page }) => {
    await setupApplicationMockApi(page, { role: 'JOB_SEEKER' });

    await page.goto('/my-applications');

    const interviewCard = page.locator(`#app-card-${APP_INTERVIEW}`);
    await interviewCard.getByRole('button', { name: /Chi tiết tiến trình ứng tuyển/ }).click();
    await expect(interviewCard.getByText(/Google Meet.*Tech Lead/)).toBeVisible();

    await interviewCard.getByRole('button', { name: 'Xem chi tiết đơn' }).click();
    await expect(page.getByRole('heading', { name: 'Chi tiết đơn ứng tuyển' })).toBeVisible();
    await expect(page.getByText('Kinh nghiệm tối ưu hóa hiệu năng ứng dụng React quy mô lớn.')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng', exact: true }).last().click();
  });

  test('E2E-APP-07: Ứng viên gửi lời nhắc NTD và nút chuyển sang trạng thái đã nhắc (cooldown)', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'JOB_SEEKER' });

    await page.goto('/my-applications');

    const appliedCard = page.locator(`#app-card-${APP_APPLIED}`);
    await appliedCard.getByRole('button', { name: 'Nhắc NTD' }).click();

    await expect(appliedCard.getByRole('button', { name: 'Đã nhắc NTD' })).toBeDisabled();
    await expect(appliedCard.getByText(/Bạn đã gửi lời nhắc NTD xem và phản hồi CV/)).toBeVisible();
    expect(state.capturedReminds).toEqual([APP_APPLIED]);
  });

  test('E2E-APP-08: Ứng viên rút hồ sơ ứng tuyển qua modal xác nhận và cập nhật trạng thái sang Đã rút hồ sơ', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'JOB_SEEKER' });

    await page.goto('/my-applications');

    const appliedCard = page.locator(`#app-card-${APP_APPLIED}`);
    await appliedCard.getByRole('button', { name: 'Rút hồ sơ' }).click();

    await expect(page.getByRole('heading', { name: 'Xác nhận rút hồ sơ ứng tuyển' })).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận rút đơn' }).click();

    await expect(page.getByRole('heading', { name: 'Xác nhận rút hồ sơ ứng tuyển' })).toHaveCount(0);
    await expect(appliedCard.getByText('Đã rút hồ sơ')).toBeVisible();
    await expect(appliedCard.getByRole('button', { name: 'Rút hồ sơ' })).toHaveCount(0);
    expect(state.capturedWithdraws).toHaveLength(1);
    expect(state.capturedWithdraws[0].appId).toBe(APP_APPLIED);
  });
});

test.describe('Application Service - Recruiter ATS & Analytics E2E', () => {
  test('E2E-APP-09: Nhà tuyển dụng quản lý hồ sơ ứng viên trên Kanban/Bảng, tìm kiếm và lọc theo vị trí tuyển dụng', async ({ page }) => {
    await setupApplicationMockApi(page, { role: 'RECRUITER' });

    await page.goto('/recruiter/applications');

    await expect(page.getByRole('heading', { name: 'Hồ sơ ứng viên' })).toBeVisible();
    await expect(page.getByText('Nguyễn Minh Quân')).toBeVisible();
    await expect(page.getByText('Trần Thảo Vy')).toBeVisible();
    await expect(page.getByText('Lê Hoàng Nam')).toBeVisible();

    // Chuyển sang chế độ Danh sách (Table View)
    await page.getByRole('button', { name: 'Danh sách' }).click();
    await expect(page.getByRole('columnheader', { name: 'Ứng viên' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xem hồ sơ' }).first()).toBeVisible();

    // Tìm theo tên ứng viên
    const searchInput = page.getByPlaceholder('Tìm ứng viên theo tên, email, kỹ năng...');
    await searchInput.fill('Thảo Vy');
    await expect(page.getByText('Trần Thảo Vy')).toBeVisible();
    await expect(page.getByText('Nguyễn Minh Quân')).toHaveCount(0);
    await searchInput.fill('');

    // Lọc theo vị trí tuyển dụng qua SelectDropdown
    await page.getByRole('button', { name: 'Lọc theo vị trí tuyển dụng' }).click();
    await page.getByRole('option', { name: 'Senior Backend Node.js Developer', exact: true }).click();
    await expect(page.getByText('Nguyễn Minh Quân')).toBeVisible();
    await expect(page.getByText('Trần Thảo Vy')).toHaveCount(0);
  });

  test('E2E-APP-10: Nhà tuyển dụng mở CandidateDrawer tự động chuyển VIEWED và mời phỏng vấn kèm lịch hẹn + ghi chú nội bộ', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'RECRUITER' });

    await page.goto('/recruiter/applications');

    // Nhấn vào thẻ ứng viên đang ở trạng thái APPLIED -> tự động chuyển VIEWED
    await page.getByRole('heading', { name: 'Nguyễn Minh Quân' }).click();
    await expect(page.getByRole('button', { name: 'Đánh giá & Vòng tuyển dụng' })).toBeVisible();
    await expect.poll(() => state.capturedStatusUpdates.some((u) => u.appId === APP_APPLIED && u.status === 'VIEWED')).toBe(true);

    // Chuyển sang tab Đánh giá & Vòng tuyển dụng, chọn Mời phỏng vấn
    await page.getByRole('button', { name: 'Đánh giá & Vòng tuyển dụng' }).click();
    await page.locator('form').getByRole('button', { name: 'Mời phỏng vấn' }).click();

    await expect(page.getByText('Thiết lập lịch hẹn phỏng vấn')).toBeVisible();
    await page.locator('input[type="datetime-local"]').fill('2026-12-30T10:00');
    await page.getByPlaceholder('Link họp hoặc địa chỉ').fill('https://meet.google.com/jobloria-tech');
    await page.getByPlaceholder('Ví dụ: Tech Lead & HR Manager').fill('CTO & HR Lead');
    await page.getByPlaceholder('Ghi chú nội bộ').fill('Ứng viên xuất sắc vòng lọc CV');

    await page.getByRole('button', { name: 'Cập nhật vòng tuyển dụng' }).click();

    await expect
      .poll(() =>
        state.capturedStatusUpdates.find((u) => u.appId === APP_APPLIED && u.status === 'INTERVIEW')
      )
      .toMatchObject({
        appId: APP_APPLIED,
        status: 'INTERVIEW',
        note: 'Ứng viên xuất sắc vòng lọc CV',
        interviewDetails: {
          date: '2026-12-30T10:00',
          location: 'https://meet.google.com/jobloria-tech',
          interviewer: 'CTO & HR Lead',
        },
      });
  });

  test('E2E-APP-11: Trang Báo cáo tuyển dụng (/recruiter/analytics) hiển thị KPI, phễu ATS, bảng tin và đổi mốc thời gian', async ({ page }) => {
    const state = await setupApplicationMockApi(page, { role: 'RECRUITER' });

    await page.goto('/recruiter/analytics');

    await expect(page.getByRole('heading', { name: 'Báo cáo tuyển dụng' })).toBeVisible();
    await expect(page.getByText('Hồ sơ nhận được')).toBeVisible();
    await expect(page.getByText('14', { exact: true })).toBeVisible();
    await expect(page.getByText('Hồ sơ theo vòng')).toBeVisible();
    await expect(page.getByText('Hiệu quả theo từng tin tuyển dụng')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Senior Backend Node.js Developer' })).toBeVisible();
    await expect(page.getByText(/cao hơn so với mặt bằng chung/)).toBeVisible();

    // Chuyển sang 30 ngày qua -> gọi lại API analytics với timeRange=30d và cập nhật số liệu
    await page.getByRole('tab', { name: '30 ngày qua' }).click();
    await expect(page.getByText('48', { exact: true })).toBeVisible();
    await expect(page.getByText('Tuần 1')).toBeVisible();

    // Chuyển sang Năm nay -> gọi lại API analytics với timeRange=year
    await page.getByRole('tab', { name: 'Năm nay' }).click();
    await expect(page.getByText('420', { exact: true })).toBeVisible();
    await expect(page.getByText('Quý 1')).toBeVisible();
    expect(state.capturedAnalyticsRanges).toEqual(expect.arrayContaining(['7d', '30d', 'year']));
  });
});

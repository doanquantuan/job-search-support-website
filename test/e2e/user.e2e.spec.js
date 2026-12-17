import { test, expect } from '@playwright/test';

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const EDU_ID_1 = '11111111-1111-4111-8111-111111111111';
const EDU_ID_2 = '11111111-1111-4111-8111-111111111112';
const EXP_ID_1 = '22222222-2222-4222-8222-222222222221';
const EXP_ID_2 = '22222222-2222-4222-8222-222222222222';
const PROJ_ID_1 = '33333333-3333-4333-8333-333333333331';
const PROJ_ID_2 = '33333333-3333-4333-8333-333333333332';
const CERT_ID_1 = '44444444-4444-4444-8444-444444444441';
const CERT_ID_2 = '44444444-4444-4444-8444-444444444442';
const AWARD_ID_1 = '55555555-5555-4555-8555-555555555551';
const AWARD_ID_2 = '55555555-5555-4555-8555-555555555552';
const SKILL_ID_1 = '66666666-6666-4666-8666-666666666661';
const CAREER_PREF_ID = '77777777-7777-4777-8777-777777777771';

const initialAuthUser = {
  id: USER_ID,
  email: 'doanquantuan@gmail.com',
  fullName: 'Đoàn Quân Tuấn',
  avatar: null,
  role: 'JOB_SEEKER',
};

const createInitialState = () => ({
  basicInfo: {
    userId: USER_ID,
    fullName: 'Đoàn Quân Tuấn',
    avatar: null,
    contactEmail: 'doanquantuan@gmail.com',
    phone: '0901234567',
    dateOfBirth: '2001-05-15T00:00:00.000Z',
    gender: 'MALE',
    address: 'TP. Hồ Chí Minh',
    githubUrl: 'https://github.com/doanquantuan',
    jobSearchStatus: 'LOOKING',
  },
  educations: [
    {
      educationId: EDU_ID_1,
      userId: USER_ID,
      institution: 'ĐH Công nghệ Kỹ thuật TP.HCM',
      major: 'Công nghệ thông tin',
      startDate: '2019-09-01T00:00:00.000Z',
      endDate: '2023-06-30T00:00:00.000Z',
      description: 'Tốt nghiệp loại Giỏi',
    },
  ],
  experiences: [
    {
      experienceId: EXP_ID_1,
      userId: USER_ID,
      companyName: 'Tech Corp',
      position: 'Backend Developer',
      startDate: '2023-07-01T00:00:00.000Z',
      endDate: '2024-12-31T00:00:00.000Z',
      description: 'Phát triển REST API với Node.js',
    },
  ],
  projects: [
    {
      projectId: PROJ_ID_1,
      userId: USER_ID,
      projectName: 'Job Search Platform',
      position: 'Backend Developer',
      startDate: '2024-01-01T00:00:00.000Z',
      endDate: '2024-06-30T00:00:00.000Z',
      description: 'Xây dựng hệ thống microservice tuyển dụng',
    },
  ],
  certificates: [
    {
      certificateId: CERT_ID_1,
      userId: USER_ID,
      certificateName: 'AWS Certified Developer',
      issuer: 'Amazon Web Services',
      issueDate: '2024-03-01T00:00:00.000Z',
      expiryDate: '2027-03-01T00:00:00.000Z',
      description: 'Chứng chỉ AWS cấp độ Associate',
    },
  ],
  awards: [
    {
      awardId: AWARD_ID_1,
      userId: USER_ID,
      awardName: 'Sinh viên 5 tốt',
      issuer: 'ĐH Công nghệ Kỹ thuật TP.HCM',
      awardDate: '2022-11-20T00:00:00.000Z',
      description: 'Danh hiệu cấp trường',
    },
  ],
  skills: [
    {
      skillId: SKILL_ID_1,
      skillName: 'Node.js',
    },
  ],
  careerPreference: {
    careerPreferenceId: CAREER_PREF_ID,
    userId: USER_ID,
    expectedSalaryMin: 15000000,
    expectedSalaryMax: 25000000,
    preferredLocation: 'TP. Hồ Chí Minh',
    careerGoal: 'Phát triển theo hướng Backend Engineer',
  },
});

const sectionByTitle = (page, title) =>
  page.locator('section').filter({
    has: page.locator('h2', { hasText: new RegExp(`^${title}$`) }),
  });

async function setupProfileApiMocks(page, state) {
  const requests = [];

  await page.addInitScript((user) => {
    localStorage.setItem('accessToken', 'mock-access-token');
    localStorage.setItem('user', JSON.stringify(user));
  }, initialAuthUser);

  const fulfillJson = (route, status, data, message = 'Thành công') =>
    route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'success', message, data }),
    });

  await page.route('**/api/v1/job-seekers/me', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.basicInfo);
    }
    if (method === 'PUT') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'basicInfo', method, body });
      state.basicInfo = { ...state.basicInfo, ...body };
      return fulfillJson(route, 200, state.basicInfo, 'Cập nhật thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/educations**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.educations);
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'educations', method, body });
      const created = { educationId: EDU_ID_2, userId: USER_ID, ...body };
      state.educations = [created, ...state.educations];
      return fulfillJson(route, 201, created, 'Thêm học vấn thành công');
    }
    if (method === 'PUT') {
      const id = url.split('/').pop();
      const body = route.request().postDataJSON();
      requests.push({ resource: 'educations', method, id, body });
      const updated = { educationId: id, userId: USER_ID, ...body };
      state.educations = state.educations.map((e) => (e.educationId === id ? updated : e));
      return fulfillJson(route, 200, updated, 'Cập nhật học vấn thành công');
    }
    if (method === 'DELETE') {
      const id = url.split('/').pop();
      requests.push({ resource: 'educations', method, id });
      state.educations = state.educations.filter((e) => e.educationId !== id);
      return fulfillJson(route, 200, null, 'Xóa học vấn thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/experiences**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.experiences);
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'experiences', method, body });
      const created = { experienceId: EXP_ID_2, userId: USER_ID, ...body };
      state.experiences = [created, ...state.experiences];
      return fulfillJson(route, 201, created, 'Thêm kinh nghiệm thành công');
    }
    if (method === 'PUT') {
      const id = url.split('/').pop();
      const body = route.request().postDataJSON();
      requests.push({ resource: 'experiences', method, id, body });
      const updated = { experienceId: id, userId: USER_ID, ...body };
      state.experiences = state.experiences.map((e) => (e.experienceId === id ? updated : e));
      return fulfillJson(route, 200, updated, 'Cập nhật kinh nghiệm thành công');
    }
    if (method === 'DELETE') {
      const id = url.split('/').pop();
      requests.push({ resource: 'experiences', method, id });
      state.experiences = state.experiences.filter((e) => e.experienceId !== id);
      return fulfillJson(route, 200, null, 'Xóa kinh nghiệm thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/projects**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.projects);
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'projects', method, body });
      const created = { projectId: PROJ_ID_2, userId: USER_ID, ...body };
      state.projects = [created, ...state.projects];
      return fulfillJson(route, 201, created, 'Thêm dự án thành công');
    }
    if (method === 'PUT') {
      const id = url.split('/').pop();
      const body = route.request().postDataJSON();
      requests.push({ resource: 'projects', method, id, body });
      const updated = { projectId: id, userId: USER_ID, ...body };
      state.projects = state.projects.map((p) => (p.projectId === id ? updated : p));
      return fulfillJson(route, 200, updated, 'Cập nhật dự án thành công');
    }
    if (method === 'DELETE') {
      const id = url.split('/').pop();
      requests.push({ resource: 'projects', method, id });
      state.projects = state.projects.filter((p) => p.projectId !== id);
      return fulfillJson(route, 200, null, 'Xóa dự án thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/certificates**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.certificates);
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'certificates', method, body });
      const created = { certificateId: CERT_ID_2, userId: USER_ID, ...body };
      state.certificates = [created, ...state.certificates];
      return fulfillJson(route, 201, created, 'Thêm chứng chỉ thành công');
    }
    if (method === 'PUT') {
      const id = url.split('/').pop();
      const body = route.request().postDataJSON();
      requests.push({ resource: 'certificates', method, id, body });
      const updated = { certificateId: id, userId: USER_ID, ...body };
      state.certificates = state.certificates.map((c) => (c.certificateId === id ? updated : c));
      return fulfillJson(route, 200, updated, 'Cập nhật chứng chỉ thành công');
    }
    if (method === 'DELETE') {
      const id = url.split('/').pop();
      requests.push({ resource: 'certificates', method, id });
      state.certificates = state.certificates.filter((c) => c.certificateId !== id);
      return fulfillJson(route, 200, null, 'Xóa chứng chỉ thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/awards**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.awards);
    }
    if (method === 'POST') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'awards', method, body });
      const created = { awardId: AWARD_ID_2, userId: USER_ID, ...body };
      state.awards = [created, ...state.awards];
      return fulfillJson(route, 201, created, 'Thêm giải thưởng thành công');
    }
    if (method === 'PUT') {
      const id = url.split('/').pop();
      const body = route.request().postDataJSON();
      requests.push({ resource: 'awards', method, id, body });
      const updated = { awardId: id, userId: USER_ID, ...body };
      state.awards = state.awards.map((a) => (a.awardId === id ? updated : a));
      return fulfillJson(route, 200, updated, 'Cập nhật giải thưởng thành công');
    }
    if (method === 'DELETE') {
      const id = url.split('/').pop();
      requests.push({ resource: 'awards', method, id });
      state.awards = state.awards.filter((a) => a.awardId !== id);
      return fulfillJson(route, 200, null, 'Xóa giải thưởng thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/skills**', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.skills);
    }
    if (method === 'PUT') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'skills', method, body });
      state.skills = (body.skills || []).map((skillName, idx) => ({
        skillId: `66666666-6666-4666-8666-66666666666${idx + 1}`,
        skillName,
      }));
      return fulfillJson(route, 200, state.skills, 'Cập nhật kỹ năng thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/job-seekers/me/profile/career-preference**', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      return fulfillJson(route, 200, state.careerPreference);
    }
    if (method === 'POST' || method === 'PUT') {
      const body = route.request().postDataJSON();
      requests.push({ resource: 'careerPreference', method, body });
      state.careerPreference = {
        careerPreferenceId: CAREER_PREF_ID,
        userId: USER_ID,
        ...body,
      };
      return fulfillJson(route, 200, state.careerPreference, 'Lưu mục tiêu nghề nghiệp thành công');
    }
    return route.continue();
  });

  await page.route('**/api/v1/notifications**', async (route) => {
    return fulfillJson(route, 200, { items: [], unreadCount: 0 });
  });

  return requests;
}

test.describe('User Profile E2E Flow', () => {
  test.setTimeout(120000);

  let state;
  let requests;

  test.beforeEach(async ({ page }) => {
    state = createInitialState();
    requests = await setupProfileApiMocks(page, state);
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'Thông tin liên hệ' })).toBeVisible();
  });

  test('E2E-USER-01: Cập nhật thông tin cá nhân', async ({ page }) => {
    await page.getByRole('button', { name: 'Chỉnh sửa thông tin liên hệ' }).click();
    await expect(page.getByText('Chỉnh sửa thông tin cơ bản')).toBeVisible();

    await page.locator('input[name="fullName"]').fill('Đoàn Quân Tuấn Updated');
    await page.locator('input[name="contactEmail"]').fill('doanquantuan.dev@gmail.com');
    await page.locator('input[name="phone"]').fill('0912345678');
    await page.locator('input[name="dateOfBirth"]').fill('2001-08-20');
    await page.locator('input[name="address"]').fill('Quận 1, TP. Hồ Chí Minh');
    await page.locator('input[name="githubUrl"]').fill('https://github.com/doanquantuan-dev');

    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(page.getByText('doanquantuan.dev@gmail.com')).toBeVisible();
    await expect(page.getByText('0912345678')).toBeVisible();
    await expect(page.getByText('Quận 1, TP. Hồ Chí Minh')).toBeVisible();
    await expect(page.getByText('github.com/doanquantuan-dev')).toBeVisible();

    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'basicInfo',
        method: 'PUT',
        body: expect.objectContaining({
          fullName: 'Đoàn Quân Tuấn Updated',
          contactEmail: 'doanquantuan.dev@gmail.com',
          phone: '0912345678',
          dateOfBirth: '2001-08-20',
          gender: 'MALE',
          address: 'Quận 1, TP. Hồ Chí Minh',
          githubUrl: 'https://github.com/doanquantuan-dev',
        }),
      }),
    );
  });

  test('E2E-USER-02: Thêm, sửa, xóa học vấn', async ({ page }) => {
    const eduSection = sectionByTitle(page, 'Học vấn');
    await expect(eduSection.getByText('ĐH Công nghệ Kỹ thuật TP.HCM')).toBeVisible();

    // Thêm học vấn mới
    await eduSection.getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.locator('input[name="primary"]').fill('ĐH Khoa học Tự nhiên TP.HCM');
    await page.locator('input[name="secondary"]').fill('Khoa học máy tính');
    await page.locator('input[name="startDate"]').fill('2023-09-01');
    await page.locator('input[name="endDate"]').fill('2025-06-30');
    await page.locator('textarea[name="description"]').fill('Chương trình cao học');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    await expect(eduSection.getByText('ĐH Khoa học Tự nhiên TP.HCM')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'educations',
        method: 'POST',
        body: expect.objectContaining({
          institution: 'ĐH Khoa học Tự nhiên TP.HCM',
          major: 'Khoa học máy tính',
          startDate: '2023-09-01',
          endDate: '2025-06-30',
          description: 'Chương trình cao học',
        }),
      }),
    );

    // Sửa học vấn vừa thêm
    await eduSection.getByRole('button', { name: 'Sửa' }).first().click();
    await page.locator('input[name="secondary"]').fill('Trí tuệ nhân tạo');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(eduSection.getByText('Trí tuệ nhân tạo')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'educations',
        method: 'PUT',
        id: EDU_ID_2,
        body: expect.objectContaining({
          institution: 'ĐH Khoa học Tự nhiên TP.HCM',
          major: 'Trí tuệ nhân tạo',
        }),
      }),
    );

    // Xóa học vấn vừa thêm
    await eduSection.getByRole('button', { name: 'Xóa' }).first().click();
    await expect(page.getByText('Xác nhận xóa')).toBeVisible();
    await page.getByRole('button', { name: 'Xóa', exact: true }).last().click();

    await expect(eduSection.getByText('ĐH Khoa học Tự nhiên TP.HCM')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'educations',
        method: 'DELETE',
        id: EDU_ID_2,
      }),
    );
  });

  test('E2E-USER-03: Thêm, sửa, xóa kinh nghiệm làm việc', async ({ page }) => {
    const expSection = sectionByTitle(page, 'Kinh nghiệm làm việc');
    await expect(expSection.getByText('Tech Corp')).toBeVisible();

    // Thêm kinh nghiệm mới
    await expSection.getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.locator('input[name="primary"]').fill('FPT Software');
    await page.locator('input[name="secondary"]').fill('Fullstack Developer');
    await page.locator('input[name="startDate"]').fill('2025-01-01');
    await page.locator('#timeline-current').check();
    await page.locator('textarea[name="description"]').fill('Phát triển hệ thống React và Node.js');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    await expect(expSection.getByText('FPT Software')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'experiences',
        method: 'POST',
        body: expect.objectContaining({
          companyName: 'FPT Software',
          position: 'Fullstack Developer',
          startDate: '2025-01-01',
          endDate: null,
        }),
      }),
    );

    // Sửa kinh nghiệm
    await expSection.getByRole('button', { name: 'Sửa' }).first().click();
    await page.locator('input[name="secondary"]').fill('Senior Fullstack Developer');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(expSection.getByText('Senior Fullstack Developer')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'experiences',
        method: 'PUT',
        id: EXP_ID_2,
        body: expect.objectContaining({
          companyName: 'FPT Software',
          position: 'Senior Fullstack Developer',
        }),
      }),
    );

    // Xóa kinh nghiệm
    await expSection.getByRole('button', { name: 'Xóa' }).first().click();
    await page.getByRole('button', { name: 'Xóa', exact: true }).last().click();

    await expect(expSection.getByText('FPT Software')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'experiences',
        method: 'DELETE',
        id: EXP_ID_2,
      }),
    );
  });

  test('E2E-USER-04: Thêm, sửa, xóa dự án', async ({ page }) => {
    const projSection = sectionByTitle(page, 'Dự án');
    await expect(projSection.getByText('Job Search Platform')).toBeVisible();

    // Thêm dự án mới
    await projSection.getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.locator('input[name="primary"]').fill('E-Commerce Microservices');
    await page.locator('input[name="secondary"]').fill('Backend Lead');
    await page.locator('input[name="startDate"]').fill('2024-07-01');
    await page.locator('input[name="endDate"]').fill('2024-12-01');
    await page.locator('textarea[name="description"]').fill('Thiết kế hệ thống đặt hàng phân tán');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    await expect(projSection.getByText('E-Commerce Microservices')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'projects',
        method: 'POST',
        body: expect.objectContaining({
          projectName: 'E-Commerce Microservices',
          position: 'Backend Lead',
          startDate: '2024-07-01',
          endDate: '2024-12-01',
        }),
      }),
    );

    // Sửa dự án
    await projSection.getByRole('button', { name: 'Sửa' }).first().click();
    await page.locator('input[name="secondary"]').fill('Tech Lead');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(projSection.getByText('Tech Lead')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'projects',
        method: 'PUT',
        id: PROJ_ID_2,
        body: expect.objectContaining({
          projectName: 'E-Commerce Microservices',
          position: 'Tech Lead',
        }),
      }),
    );

    // Xóa dự án
    await projSection.getByRole('button', { name: 'Xóa' }).first().click();
    await page.getByRole('button', { name: 'Xóa', exact: true }).last().click();

    await expect(projSection.getByText('E-Commerce Microservices')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'projects',
        method: 'DELETE',
        id: PROJ_ID_2,
      }),
    );
  });

  test('E2E-USER-05: Thêm, sửa, xóa chứng chỉ', async ({ page }) => {
    const certSection = sectionByTitle(page, 'Chứng chỉ');
    await expect(certSection.getByText('AWS Certified Developer')).toBeVisible();

    // Thêm chứng chỉ mới
    await certSection.getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.locator('input[name="primary"]').fill('IELTS 7.5');
    await page.locator('input[name="secondary"]').fill('British Council');
    await page.locator('input[name="startDate"]').fill('2024-05-10');
    await page.locator('input[name="endDate"]').fill('2026-05-10');
    await page.locator('textarea[name="description"]').fill('Reading 8.0, Listening 8.0');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    await expect(certSection.getByText('IELTS 7.5')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'certificates',
        method: 'POST',
        body: expect.objectContaining({
          certificateName: 'IELTS 7.5',
          issuer: 'British Council',
          issueDate: '2024-05-10',
          expiryDate: '2026-05-10',
        }),
      }),
    );

    // Sửa chứng chỉ
    await certSection.getByRole('button', { name: 'Sửa' }).first().click();
    await page.locator('input[name="primary"]').fill('IELTS 8.0');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(certSection.getByText('IELTS 8.0')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'certificates',
        method: 'PUT',
        id: CERT_ID_2,
        body: expect.objectContaining({
          certificateName: 'IELTS 8.0',
          issuer: 'British Council',
        }),
      }),
    );

    // Xóa chứng chỉ
    await certSection.getByRole('button', { name: 'Xóa' }).first().click();
    await page.getByRole('button', { name: 'Xóa', exact: true }).last().click();

    await expect(certSection.getByText('IELTS 8.0')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'certificates',
        method: 'DELETE',
        id: CERT_ID_2,
      }),
    );
  });

  test('E2E-USER-06: Thêm, sửa, xóa giải thưởng', async ({ page }) => {
    const awardSection = sectionByTitle(page, 'Giải thưởng');
    await expect(awardSection.getByText('Sinh viên 5 tốt')).toBeVisible();

    // Thêm giải thưởng mới
    await awardSection.getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.locator('input[name="primary"]').fill('Giải Nhất Hackathon 2024');
    await page.locator('input[name="secondary"]').fill('VNG Corporation');
    await page.locator('input[name="startDate"]').fill('2024-10-15');
    await page.locator('textarea[name="description"]').fill('Sản phẩm AI hỗ trợ tuyển dụng');
    await page.getByRole('button', { name: 'Thêm mới' }).click();

    await expect(awardSection.getByText('Giải Nhất Hackathon 2024')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'awards',
        method: 'POST',
        body: expect.objectContaining({
          awardName: 'Giải Nhất Hackathon 2024',
          issuer: 'VNG Corporation',
          awardDate: '2024-10-15',
        }),
      }),
    );

    // Sửa giải thưởng
    await awardSection.getByRole('button', { name: 'Sửa' }).first().click();
    await page.locator('input[name="primary"]').fill('Giải Đặc Biệt Hackathon 2024');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(awardSection.getByText('Giải Đặc Biệt Hackathon 2024')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'awards',
        method: 'PUT',
        id: AWARD_ID_2,
        body: expect.objectContaining({
          awardName: 'Giải Đặc Biệt Hackathon 2024',
          issuer: 'VNG Corporation',
        }),
      }),
    );

    // Xóa giải thưởng
    await awardSection.getByRole('button', { name: 'Xóa' }).first().click();
    await page.getByRole('button', { name: 'Xóa', exact: true }).last().click();

    await expect(awardSection.getByText('Giải Đặc Biệt Hackathon 2024')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'awards',
        method: 'DELETE',
        id: AWARD_ID_2,
      }),
    );
  });

  test('E2E-USER-07: Thêm và xóa kỹ năng', async ({ page }) => {
    const skillSection = sectionByTitle(page, 'Kỹ năng');
    await expect(skillSection.getByText('Node.js')).toBeVisible();

    await page.getByRole('button', { name: 'Chỉnh sửa kỹ năng' }).click();
    await expect(page.getByText('Thêm / chỉnh sửa kỹ năng')).toBeVisible();

    await page.getByPlaceholder('Nhập tên kỹ năng và nhấn Enter...').fill('ReactJS');
    await page.locator('form').getByRole('button', { name: 'Thêm', exact: true }).click();
    await page.getByRole('button', { name: 'Xóa Node.js' }).click();
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(skillSection.getByText('ReactJS')).toBeVisible();
    await expect(skillSection.getByText('Node.js')).not.toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'skills',
        method: 'PUT',
        body: { skills: ['ReactJS'] },
      }),
    );
  });

  test('E2E-USER-08: Cập nhật mục tiêu nghề nghiệp', async ({ page }) => {
    const careerSection = sectionByTitle(page, 'Mục tiêu nghề nghiệp');
    await expect(careerSection.getByText('TP. Hồ Chí Minh')).toBeVisible();

    await page.getByRole('button', { name: 'Chỉnh sửa mục tiêu nghề nghiệp' }).click();
    await page.locator('input[name="expectedSalaryMin"]').fill('20000000');
    await page.locator('input[name="expectedSalaryMax"]').fill('30000000');
    await page.locator('input[name="preferredLocation"]').fill('Hà Nội / Remote');
    await page.locator('textarea[name="careerGoal"]').fill('Trở thành Senior Backend Engineer trong 2 năm tới');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect(careerSection.getByText('20 triệu - 30 triệu / tháng')).toBeVisible();
    await expect(careerSection.getByText('Hà Nội / Remote')).toBeVisible();
    await expect(careerSection.getByText('Trở thành Senior Backend Engineer trong 2 năm tới')).toBeVisible();
    expect(requests).toContainEqual(
      expect.objectContaining({
        resource: 'careerPreference',
        method: 'PUT',
        body: expect.objectContaining({
          expectedSalaryMin: 20000000,
          expectedSalaryMax: 30000000,
          preferredLocation: 'Hà Nội / Remote',
          careerGoal: 'Trở thành Senior Backend Engineer trong 2 năm tới',
        }),
      }),
    );
  });
});

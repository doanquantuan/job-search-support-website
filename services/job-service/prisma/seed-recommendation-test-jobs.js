import 'dotenv/config';
import { publish } from '#shared/rabbitmq/publisher.js';
import { closeRabbitMQ } from '#shared/rabbitmq/connection.js';
import prisma from '../src/config/prisma.js';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
for (const name of ['DATABASE_URL', 'RABBITMQ_URL']) {
  const value = process.env[name];
  if (!value || !localHosts.has(new URL(value).hostname)) {
    throw new Error(`${name} phải trỏ đến môi trường local để nạp tin thử nghiệm.`);
  }
}

const backend = '20000000-0000-4000-8000-000000000102';
const fullstack = '20000000-0000-4000-8000-000000000103';
const frontend = '20000000-0000-4000-8000-000000000101';
const design = '20000000-0000-4000-8000-000000000201';
const now = new Date();
const deadline = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);

const fixtures = [
  {
    title: 'Backend Developer Intern (Node.js / Express / MongoDB)',
    description: 'Phát triển REST API cho tài khoản, hồ sơ người dùng và dịch vụ nội bộ. Viết API có phân trang, xử lý lỗi, xác thực JWT và phân quyền theo vai trò.',
    requirements: 'Sinh viên năm cuối ngành CNTT. Đã xây dựng một dự án dùng JavaScript, Node.js, Express và Mongoose. Biết Git và Postman. Redis hoặc Docker là lợi thế.',
    skills: ['JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'REST API', 'JWT', 'Redis', 'Git', 'Postman'],
    specializationId: backend,
  },
  {
    title: 'Backend Intern – Nền tảng học trực tuyến',
    description: 'Tham gia xây dựng API khóa học, ghi danh, đánh giá và bài kiểm tra. Hỗ trợ lưu tiến độ học, tích hợp thanh toán và lưu trữ nội dung video.',
    requirements: 'Có dự án dùng Node.js, Express và MongoDB. Hiểu cache Redis, xác thực JWT và phân quyền. Từng dùng Cloudflare R2, HLS hoặc cổng thanh toán là lợi thế.',
    skills: ['Node.js', 'Express.js', 'MongoDB', 'Redis', 'JWT', 'Cloudflare R2', 'HLS', 'PayOS'],
    specializationId: backend,
  },
  {
    title: 'Backend Intern – Chat và thông báo thời gian thực',
    description: 'Phát triển API và Socket.IO cho nhắn tin, thông báo và quản lý phiên người dùng. Sửa lỗi đồng bộ trạng thái và viết kiểm thử cho luồng xác thực.',
    requirements: 'Biết JavaScript, Node.js, Express và MongoDB. Từng xây dựng chat hoặc thông báo thời gian thực. Hiểu JWT và bcrypt.',
    skills: ['JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'Socket.IO', 'JWT', 'bcrypt', 'REST API'],
    specializationId: backend,
  },
  {
    title: 'Full-stack Intern (React / Node.js) – thiên về Backend',
    description: 'Xây dựng API quản lý hồ sơ và nội dung bằng Express. Kết nối API với giao diện React và hỗ trợ sửa lỗi trạng thái với Zustand hoặc Redux Toolkit.',
    requirements: 'Có dự án React và Node.js. Biết MongoDB, REST API, JWT và Tailwind CSS. Chấp nhận sinh viên đang học.',
    skills: ['React', 'Node.js', 'Express.js', 'MongoDB', 'Zustand', 'Redux Toolkit', 'Tailwind CSS', 'JWT'],
    specializationId: fullstack,
  },
  {
    title: 'Backend Developer Intern (Java / Spring Boot)',
    description: 'Phát triển REST API và truy vấn dữ liệu cho ứng dụng quản lý đơn vị vận hành. Viết kiểm thử cho lớp dịch vụ và các thao tác với cơ sở dữ liệu.',
    requirements: 'Đã làm dự án Java với Spring Boot, Spring Data JPA và PostgreSQL. Hiểu Maven và JUnit. Có thể học nghiệp vụ trong thời gian thực tập.',
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'JPA', 'REST API', 'JUnit', 'Maven'],
    specializationId: backend,
  },
  {
    title: 'Senior Backend Engineer (Node.js / MongoDB / Redis)',
    description: 'Chịu trách nhiệm kiến trúc dịch vụ Node.js, Redis và MongoDB. Điều phối thay đổi schema, xử lý sự cố trên hệ thống production và hướng dẫn đội kỹ thuật.',
    requirements: 'Tối thiểu 5 năm kinh nghiệm backend thương mại và đã sở hữu một hệ thống production. Có kinh nghiệm Kafka, Kubernetes, giám sát và xử lý sự cố.',
    skills: ['Node.js', 'MongoDB', 'Redis', 'REST API', 'Kafka', 'Kubernetes', 'Observability'],
    specializationId: backend,
    jobLevel: 'SENIOR',
    employmentType: 'FULL_TIME',
    experienceMin: 5,
    experienceMax: 8,
    salaryMin: 35000000,
    salaryMax: 50000000,
  },
  {
    title: 'Frontend Intern (Vue 3 / TypeScript)',
    description: 'Phát triển giao diện responsive, component và tương tác trên trình duyệt cho bảng điều khiển nội bộ. Viết kiểm thử giao diện và sửa lỗi hiển thị.',
    requirements: 'Đã làm dự án Vue 3 với TypeScript và Pinia. Biết HTML, CSS và kiểm thử component.',
    skills: ['Vue.js', 'TypeScript', 'Pinia', 'CSS', 'Vitest', 'Accessibility'],
    specializationId: frontend,
  },
  {
    title: 'UI/UX Design Intern (Figma)',
    description: 'Nghiên cứu người dùng, phác thảo luồng thao tác và thiết kế prototype cho ứng dụng di động. Hỗ trợ xây dựng thư viện thành phần trên Figma.',
    requirements: 'Có portfolio thiết kế giao diện và giải thích được quyết định thiết kế. Biết Figma, prototyping và phương pháp phỏng vấn người dùng.',
    skills: ['Figma', 'Prototyping', 'User Research', 'Design System', 'Wireframing'],
    specializationId: design,
  },
];

try {
  // Reuse the seeded recruiter and company so the fixtures have working company links.
  const owner = await prisma.jobPost.findUniqueOrThrow({
    where: { jobId: '30000000-0000-4000-8000-000000000201' },
    select: { userId: true, companyId: true },
  });
  const jobs = await prisma.$transaction(fixtures.map(({ specializationId, ...fixture }, index) => {
    const jobId = `3ef00000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
    const data = {
      ...owner,
      province: 'TP. Hồ Chí Minh',
      address: 'TP. Hồ Chí Minh',
      benefits: 'Dữ liệu kiểm thử mô hình trên môi trường local.',
      workingHours: 'Thứ 2 – Thứ 6',
      salaryType: 'RANGE',
      salaryMin: 4000000,
      salaryMax: 7000000,
      experienceMin: 0,
      experienceMax: 1,
      jobLevel: 'INTERN',
      educationLevel: 'NO_REQUIREMENT',
      vacancies: 2,
      workMode: 'HYBRID',
      employmentType: 'INTERNSHIP',
      ...fixture,
      title: `[Test] ${fixture.title}`,
      status: 'PUBLISHED',
      publishedAt: now,
      deadline,
      jobPostSpecializations: { connectOrCreate: {
        where: { jobId_specializationId: { jobId, specializationId } },
        create: { specializationId },
      } },
    };
    return prisma.jobPost.upsert({ where: { jobId }, create: { jobId, ...data }, update: data });
  }));

  for (const { jobId, title } of jobs) {
    await publish({ exchange: 'job_exchange', routingKey: 'job.updated', data: { jobId } });
    console.log(`${jobId} ${title}`);
  }
} finally {
  await closeRabbitMQ();
  await prisma.$disconnect();
}

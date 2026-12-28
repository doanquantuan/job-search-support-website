import { consume } from '#shared/rabbitmq/consumer.js';
import prisma from '../config/prisma.js';

const EXCHANGE_NAME = 'auth_events';
const QUEUE_NAME = 'user_service_auth_events';
const ROUTING_KEYS = ['user.verified', 'user.created'];

// Xử lý sự kiện tạo/đồng bộ người dùng dựa vào Role tương ứng
// Đảm bảo tính Idempotency (không bị lỗi nếu event được gửi nhiều lần)
export async function handleUserEvent({ userId, email, fullName, avatar, role, isVerified = true, status = 'ACTIVE' }) {
  if (!userId) {
    console.warn('[user-service] Bỏ qua event: userId bị thiếu');
    return;
  }

  const normalizedRole = (role || 'JOB_SEEKER').toUpperCase();
  const safeFullName = fullName?.trim() || email?.split('@')[0] || 'User';

  await prisma.$transaction(async (tx) => {
    // 1. Đồng bộ bản ghi User cơ bản (CQRS / Data Replication)
    // Không ghi đè fullName/avatar tùy chỉnh của user đã tồn tại khi đăng nhập lại qua OAuth
    const existingUser = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true, avatar: true },
    });

    const validRole = ['JOB_SEEKER', 'RECRUITER', 'ADMIN'].includes(normalizedRole)
      ? normalizedRole
      : 'JOB_SEEKER';

    if (existingUser) {
      const isPlaceholderEmail = existingUser.email?.endsWith('@placeholder.local');
      const isPlaceholderName = !existingUser.fullName || existingUser.fullName === 'User';
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(email && (isPlaceholderEmail || existingUser.email !== email) ? { email } : {}),
          ...(isPlaceholderName ? { fullName: safeFullName } : {}),
          ...(!existingUser.avatar && avatar ? { avatar } : {}),
          role: validRole,
          isVerified,
        },
      });
    } else {
      await tx.user.create({
        data: {
          id: userId,
          email: email || `${userId}@placeholder.local`,
          fullName: safeFullName,
          avatar: avatar || null,
          role: validRole,
          status,
          isVerified,
        },
      });
    }

    // 2. Khởi tạo cấu trúc phân hệ dựa theo Role tương ứng (Đảm bảo Idempotent)
    switch (normalizedRole) {
      case 'JOB_SEEKER': {
        const existing = await tx.jobSeeker.findUnique({
          where: { userId },
        });

        if (existing) {
          console.log(`[user-service] JobSeeker ${userId} đã tồn tại.`);
          return;
        }

        await tx.jobSeeker.create({
          data: {
            userId,
            jobSeekingStatus: 'LOOKING',
            profile: {
              create: {
                contactEmail: email || null,
              },
            },
          },
        });
        console.log(`[user-service] Đã tạo thành công JobSeeker & Profile rỗng cho userId: ${userId}`);
        break;
      }

      case 'RECRUITER': {
        const existing = await tx.recruiter.findUnique({
          where: { userId },
        });

        if (existing) {
          console.log(`[user-service] Recruiter ${userId} đã tồn tại.`);
          return;
        }

        await tx.recruiter.create({
          data: {
            userId,
            isVerified: false,
          },
        });
        console.log(`[user-service] Đã tạo thành công Recruiter cho userId: ${userId}`);
        break;
      }

      case 'ADMIN': {
        const existing = await tx.admin.findUnique({
          where: { userId },
        });

        if (existing) {
          console.log(`[user-service] Admin ${userId} đã tồn tại.`);
          return;
        }

        await tx.admin.create({
          data: { userId },
        });
        console.log(`[user-service] Đã tạo thành công Admin cho userId: ${userId}`);
        break;
      }

      default:
        console.warn(`[user-service] Bỏ qua khởi tạo chi tiết: Role "${role}" không được hỗ trợ`);
    }
  });
}

// Khởi chạy RabbitMQ Consumer lắng nghe các auth events
export async function startAuthEventConsumer() {
  return consume({
    exchange: EXCHANGE_NAME,
    exchangeType: 'topic',
    queue: QUEUE_NAME,
    routingKeys: ROUTING_KEYS,
    handler: async (event) => {
      const eventData = event.data || event;
      if (!eventData?.userId) {
        throw Object.assign(new Error('Auth event thiếu userId'), { nonRetryable: true });
      }
      await handleUserEvent(eventData);
    },
  });
}

export default {
  startAuthEventConsumer,
  handleUserEvent,
};

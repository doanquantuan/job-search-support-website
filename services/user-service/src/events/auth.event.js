import { consume } from '#shared/rabbitmq/consumer.js';
import { onRabbitMQReconnect } from '#shared/rabbitmq/connection.js';
import prisma from '../config/prisma.js';

const EXCHANGE_NAME = 'auth_events';
const QUEUE_NAME = 'user_service_auth_events';
const ROUTING_KEYS = ['user.verified', 'user.created'];

export async function handleUserEvent({ userId, email, fullName, avatar, role, isVerified = true, status = 'ACTIVE' }) {
  if (!userId) {
    console.warn('[user-service] Bỏ qua event: userId bị thiếu');
    return;
  }

  const normalizedRole = (role || 'JOB_SEEKER').toUpperCase();
  const safeFullName = fullName?.trim() || email?.split('@')[0] || 'User';

  await prisma.$transaction(async (tx) => {

    await tx.user.upsert({
      where: { id: userId },
      update: {
        ...(email ? { email } : {}),
        fullName: safeFullName,
        ...(avatar ? { avatar } : {}),
        role: ['JOB_SEEKER', 'RECRUITER', 'ADMIN'].includes(normalizedRole) ? normalizedRole : 'JOB_SEEKER',
        isVerified,
      },
      create: {
        id: userId,
        email: email || `${userId}@placeholder.local`,
        fullName: safeFullName,
        avatar: avatar || null,
        role: ['JOB_SEEKER', 'RECRUITER', 'ADMIN'].includes(normalizedRole) ? normalizedRole : 'JOB_SEEKER',
        status,
        isVerified,
      },
    });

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

export async function startAuthEventConsumer() {
  return consume({
    exchange: EXCHANGE_NAME,
    exchangeType: 'topic',
    queue: QUEUE_NAME,
    routingKeys: ROUTING_KEYS,
    handler: async (event) => {
      const eventData = event.data || event;
      await handleUserEvent(eventData);
    },
  });
}

onRabbitMQReconnect(async () => {
  console.log('[user-service] Đang khởi động lại AuthEventConsumer sau khi RabbitMQ reconnect...');
  await startAuthEventConsumer();
});

export default {
  startAuthEventConsumer,
  handleUserEvent,
};

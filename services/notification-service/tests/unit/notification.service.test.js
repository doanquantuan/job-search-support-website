import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import notificationService from '../../src/services/notification.service.js';
import notificationRepository from '../../src/repositories/notification.repository.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../src/utils/errors.util.js';

describe('NotificationService Unit Tests (ESM)', () => {
  const userId = 'a0000000-0000-0000-0000-000000000001';
  const otherUserId = 'b0000000-0000-0000-0000-000000000002';
  const notificationId = 'n0000000-0000-0000-0000-000000000001';

  const mockNotificationRecord = {
    notificationId,
    userId,
    title: 'Cập nhật trạng thái',
    content: 'Hồ sơ của bạn đã được duyệt',
    type: 'APPLICATION',
    isRead: false,
    targetUrl: '/applications/123',
    metadata: { applicationId: '123' },
    eventId: 'evt-001',
    createdAt: new Date('2026-10-29T10:00:00Z'),
  };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. getNotifications', () => {
    it('Lấy danh sách thông báo phân trang thành công', async () => {
      jest.spyOn(notificationRepository, 'findByUserId').mockResolvedValue({
        notifications: [mockNotificationRecord],
        totalCount: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });

      const result = await notificationService.getNotifications(userId, { page: 1, limit: 10 });

      expect(notificationRepository.findByUserId).toHaveBeenCalledWith(userId, {
        page: 1,
        limit: 10,
        isRead: undefined,
        type: undefined,
      });
      expect(result.items).toHaveLength(1);
      expect(result.items[0].notificationId).toBe(notificationId);
      expect(result.pagination.totalCount).toBe(1);
      expect(result.pagination.totalPages).toBe(1);
    });

    it('Lấy danh sách kèm bộ lọc isRead và type', async () => {
      jest.spyOn(notificationRepository, 'findByUserId').mockResolvedValue({
        notifications: [],
        totalCount: 0,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });

      await notificationService.getNotifications(userId, {
        page: 1,
        limit: 10,
        isRead: false,
        type: 'SECURITY',
      });

      expect(notificationRepository.findByUserId).toHaveBeenCalledWith(userId, {
        page: 1,
        limit: 10,
        isRead: false,
        type: 'SECURITY',
      });
    });
  });

  describe('2. getUnreadCount', () => {
    it('Trả về số lượng thông báo chưa đọc chính xác', async () => {
      jest.spyOn(notificationRepository, 'countUnread').mockResolvedValue(5);

      const result = await notificationService.getUnreadCount(userId);

      expect(notificationRepository.countUnread).toHaveBeenCalledWith(userId);
      expect(result).toEqual({ unreadCount: 5 });
    });
  });

  describe('3. getNotificationById', () => {
    it('Lấy thông báo thành công và tự động đánh dấu đã đọc nếu chưa đọc', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(mockNotificationRecord);
      jest.spyOn(notificationRepository, 'markAsRead').mockResolvedValue({
        ...mockNotificationRecord,
        isRead: true,
      });

      const result = await notificationService.getNotificationById(userId, notificationId);

      expect(notificationRepository.findById).toHaveBeenCalledWith(notificationId);
      expect(notificationRepository.markAsRead).toHaveBeenCalledWith(notificationId);
      expect(result.isRead).toBe(true);
    });

    it('Ném NotFoundError nếu thông báo không tồn tại', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(null);

      await expect(
        notificationService.getNotificationById(userId, 'non-existent-id')
      ).rejects.toThrow(NotFoundError);
    });

    it('Ném ForbiddenError nếu thông báo thuộc về người dùng khác (Chống IDOR)', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue({
        ...mockNotificationRecord,
        userId: otherUserId,
      });

      await expect(
        notificationService.getNotificationById(userId, notificationId)
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('4. markAsRead', () => {
    it('Đánh dấu đã đọc thành công khi là chủ sở hữu', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(mockNotificationRecord);
      jest.spyOn(notificationRepository, 'markAsRead').mockResolvedValue({
        ...mockNotificationRecord,
        isRead: true,
      });

      const result = await notificationService.markAsRead(userId, notificationId);

      expect(notificationRepository.markAsRead).toHaveBeenCalledWith(notificationId);
      expect(result.isRead).toBe(true);
    });

    it('Ném NotFoundError nếu id không tồn tại', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(null);

      await expect(
        notificationService.markAsRead(userId, notificationId)
      ).rejects.toThrow(NotFoundError);
    });

    it('Ném ForbiddenError nếu cố tình mark read thông báo của user khác', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue({
        ...mockNotificationRecord,
        userId: otherUserId,
      });

      await expect(
        notificationService.markAsRead(userId, notificationId)
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('5. markAllAsRead', () => {
    it('Đánh dấu tất cả là đã đọc và trả về số lượng bản ghi cập nhật', async () => {
      jest.spyOn(notificationRepository, 'markAllAsRead').mockResolvedValue({ count: 7 });

      const result = await notificationService.markAllAsRead(userId);

      expect(notificationRepository.markAllAsRead).toHaveBeenCalledWith(userId);
      expect(result).toEqual({ updatedCount: 7 });
    });
  });

  describe('6. deleteNotification', () => {
    it('Xóa thông báo thành công khi đúng chủ sở hữu', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(mockNotificationRecord);
      jest.spyOn(notificationRepository, 'deleteById').mockResolvedValue(mockNotificationRecord);

      const result = await notificationService.deleteNotification(userId, notificationId);

      expect(notificationRepository.deleteById).toHaveBeenCalledWith(notificationId);
      expect(result).toEqual({ success: true });
    });

    it('Ném NotFoundError nếu thông báo không tồn tại', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(null);

      await expect(
        notificationService.deleteNotification(userId, notificationId)
      ).rejects.toThrow(NotFoundError);
    });

    it('Ném ForbiddenError nếu cố xóa thông báo của user khác (Chống IDOR)', async () => {
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue({
        ...mockNotificationRecord,
        userId: otherUserId,
      });

      await expect(
        notificationService.deleteNotification(userId, notificationId)
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('7. createSystemNotification', () => {
    it('Tạo thông báo hệ thống và phát realtime qua Socket.IO', async () => {
      jest.spyOn(notificationRepository, 'create').mockResolvedValue(mockNotificationRecord);

      const mockIO = { to: jest.fn().mockReturnThis(), emit: jest.fn() };
      notificationService.setSocketIO(mockIO);

      const result = await notificationService.createSystemNotification({
        recipientId: userId,
        title: 'Bảo trì hệ thống',
        content: 'Hệ thống sẽ bảo trì vào 0h đêm nay',
        type: 'SYSTEM',
      });

      expect(notificationRepository.create).toHaveBeenCalled();
      expect(mockIO.to).toHaveBeenCalledWith(`user:${userId}`);
      expect(mockIO.emit).toHaveBeenCalledWith('notification:new', expect.objectContaining({
        title: mockNotificationRecord.title,
      }));
      expect(result.notificationId).toBe(notificationId);
    });
  });

  describe('8. processDomainEvent (RabbitMQ Consumer Handler)', () => {
    it('Ném BadRequestError nếu sự kiện thiếu recipientId', async () => {
      await expect(
        notificationService.processDomainEvent({
          eventId: 'evt-123',
          event: 'application.status_changed',
          data: {},
        })
      ).rejects.toThrow(BadRequestError);
    });

    it('Chống trùng lặp (Idempotent): Nếu eventId và recipientId đã tồn tại thì bỏ qua không tạo mới', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(mockNotificationRecord);
      jest.spyOn(notificationRepository, 'create');

      const result = await notificationService.processDomainEvent({
        eventId: 'evt-001',
        event: 'application.status_changed',
        recipientId: userId,
        data: {},
      });

      expect(result.duplicate).toBe(true);
      expect(notificationRepository.create).not.toHaveBeenCalled();
    });

    it('Chống race condition (P2002): trả duplicate: true nếu DB báo trùng unique eventId+userId', async () => {
      jest
        .spyOn(notificationRepository, 'findByEventAndUser')
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockNotificationRecord);
      jest
        .spyOn(notificationRepository, 'create')
        .mockRejectedValueOnce(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

      const result = await notificationService.processDomainEvent({
        eventId: 'evt-001',
        event: 'application.status_changed',
        recipientId: userId,
        data: {},
      });

      expect(result.duplicate).toBe(true);
      expect(result.notification.notificationId).toBe(notificationId);
    });

    it('Xử lý event mới: Lưu DB và phát realtime qua Socket.IO', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockResolvedValue(mockNotificationRecord);

      const mockIO = { to: jest.fn().mockReturnThis(), emit: jest.fn() };
      notificationService.setSocketIO(mockIO);

      const result = await notificationService.processDomainEvent({
        eventId: 'evt-new-999',
        event: 'company.verification.status_changed',
        recipientId: userId,
        data: {
          companyName: 'Công ty Test ABC',
          verificationStatus: 'APPROVED',
        },
      });

      expect(result.duplicate).toBe(false);
      expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        userId,
        type: 'COMPANY',
        targetUrl: '/recruiter/verification',
        eventId: 'evt-new-999',
      }));
      expect(mockIO.to).toHaveBeenCalledWith(`user:${userId}`);
      expect(mockIO.emit).toHaveBeenCalledWith('notification:new', expect.any(Object));
    });

    it('Xử lý company.verification.status_changed trạng thái ADDITIONAL_INFO_REQUIRED', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockImplementation(async (data) => ({
        ...mockNotificationRecord,
        ...data,
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-add-info',
        event: 'company.verification.status_changed',
        recipientId: userId,
        data: {
          companyName: 'Công ty ABC',
          verificationStatus: 'ADDITIONAL_INFO_REQUIRED',
          adminNote: 'Bổ sung ảnh GPKD rõ nét hơn',
        },
      });

      expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        type: 'COMPANY',
        title: 'Yêu cầu bổ sung hồ sơ xác thực công ty',
        targetUrl: '/recruiter/verification',
      }));
    });

    it('Xử lý application.withdrawn và job.auto_hidden cho Recruiter', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockImplementation(async (data) => ({
        ...mockNotificationRecord,
        ...data,
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-withdraw-1',
        event: 'application.withdrawn',
        recipientId: userId,
        data: {
          jobId: 'job-123',
          jobTitle: 'Senior React Developer',
          candidateName: 'Nguyễn Văn A',
          note: 'Đã nhận offer khác',
        },
      });

      expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        type: 'APPLICATION',
        title: 'Ứng viên đã rút hồ sơ ứng tuyển',
        targetUrl: '/recruiter/jobs/job-123/candidates',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-autohide-1',
        event: 'job.auto_hidden',
        recipientId: userId,
        data: {
          jobId: 'job-123',
          jobTitle: 'Senior React Developer',
        },
      });

      expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        type: 'JOB',
        title: 'Tin tuyển dụng tạm thời bị ẩn',
        targetUrl: '/recruiter/jobs',
      }));
    });

    it('Xử lý đầy đủ các routing key còn lại và admin:room cho job.report_alert', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockImplementation(async (data) => ({
        ...mockNotificationRecord,
        ...data,
      }));
      const mockIO = { to: jest.fn().mockReturnThis(), emit: jest.fn() };
      notificationService.setSocketIO(mockIO);

      // 1. company.verification.status_changed REJECTED
      await notificationService.processDomainEvent({
        eventId: 'evt-comp-rej',
        event: 'company.verification.status_changed',
        recipientId: userId,
        data: { companyName: 'Bad Co', verificationStatus: 'REJECTED', rejectionReason: 'Sai MST' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'COMPANY',
        title: 'Hồ sơ xác thực công ty bị từ chối',
        content: expect.stringContaining('Sai MST'),
      }));

      // 2. application.status_changed, submitted, reminded
      await notificationService.processDomainEvent({
        eventId: 'evt-app-chg',
        event: 'application.status_changed',
        recipientId: userId,
        data: { applicationId: 'app-1', jobTitle: 'NodeJS', status: 'INTERVIEW' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'APPLICATION',
        targetUrl: '/my-applications?applicationId=app-1',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-app-sub',
        event: 'application.submitted',
        recipientId: userId,
        data: { jobId: 'job-9', jobTitle: 'QA', candidateName: 'Bình' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        targetUrl: '/recruiter/jobs/job-9/candidates',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-app-rem',
        event: 'application.reminded',
        recipientId: userId,
        data: { jobTitle: 'QA', candidateName: 'Bình' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        title: 'Ứng viên nhắc nhở xem hồ sơ',
      }));

      // 3. auth.password_changed & user.status_changed
      await notificationService.processDomainEvent({
        eventId: 'evt-pwd',
        event: 'auth.password_changed',
        recipientId: userId,
        data: {},
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'SECURITY',
        targetUrl: '/account/security',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-user-st',
        event: 'user.status_changed',
        recipientId: userId,
        data: { status: 'LOCKED' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'SECURITY',
        targetUrl: '/profile',
      }));

      // 4. chat.message_sent (cắt chuỗi > 60 ký tự)
      const longMsg = 'A'.repeat(70);
      await notificationService.processDomainEvent({
        eventId: 'evt-chat',
        event: 'chat.message_sent',
        recipientId: userId,
        data: { conversationId: 'conv-1', senderName: 'HR', content: longMsg },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'MESSAGE',
        content: `${'A'.repeat(57)}...`,
        targetUrl: '/chat/conv-1',
      }));

      // 5. report.resolved & job.report_alert (ADMIN_GROUP -> admin:room)
      await notificationService.processDomainEvent({
        eventId: 'evt-rep',
        event: 'report.resolved',
        recipientId: userId,
        data: { targetName: 'Tin giả mạo' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'SYSTEM',
        targetUrl: '/reports',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-alert',
        event: 'job.report_alert',
        recipientId: 'ADMIN_GROUP',
        data: { jobId: 'job-bad', jobTitle: 'Scam Job' },
      });
      expect(mockIO.to).toHaveBeenCalledWith('admin:room');

      // 6. company.job_posted & fallback unknown routing key
      await notificationService.processDomainEvent({
        eventId: 'evt-comp-job',
        event: 'company.job_posted',
        recipientId: userId,
        data: { jobId: 'job-77', jobTitle: 'Go Dev', companyName: 'VNG' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        type: 'JOB',
        targetUrl: '/jobs/job-77',
      }));

      await notificationService.processDomainEvent({
        eventId: 'evt-unknown',
        event: 'custom.unknown',
        recipientId: userId,
        data: { title: 'Custom', content: 'Body', targetUrl: '/custom' },
      });
      expect(notificationRepository.create).toHaveBeenLastCalledWith(expect.objectContaining({
        title: 'Custom',
        targetUrl: '/custom',
      }));
    });

    it('job.matched bỏ qua khi không phải PUBLISHED hoặc đã ứng tuyển, tạo thông báo khi hợp lệ', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockImplementation(async (data) => ({
        ...mockNotificationRecord,
        ...data,
      }));

      const draftRes = await notificationService.processDomainEvent({
        eventId: 'evt-jm-draft',
        event: 'job.matched',
        recipientId: userId,
        data: { jobId: 'j1', status: 'DRAFT' },
      });
      expect(draftRes).toBeNull();

      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { hasApplied: true } }),
      });
      const appliedRes = await notificationService.processDomainEvent({
        eventId: 'evt-jm-applied',
        event: 'job.matched',
        recipientId: userId,
        data: { jobId: 'j2', status: 'PUBLISHED' },
      });
      expect(appliedRes).toBeNull();

      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { hasApplied: false } }),
      });
      const validRes = await notificationService.processDomainEvent({
        eventId: 'evt-jm-ok',
        event: 'job.matched',
        recipientId: userId,
        data: { jobId: 'j3', status: 'PUBLISHED', jobTitle: 'AI Engineer', companyName: 'VinAI' },
      });
      expect(validRes.duplicate).toBe(false);
      expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        type: 'JOB',
        targetUrl: '/jobs/j3',
      }));
    });

    it('emitRealtimeNotification không lỗi khi chưa gắn socketIOInstance', () => {
      notificationService.setSocketIO(null);
      expect(() => notificationService.emitRealtimeNotification(userId, { title: 'Hi' })).not.toThrow();
    });

    it('getNotificationById và markAsRead không gọi update lại nếu đã đọc sẵn', async () => {
      const alreadyRead = { ...mockNotificationRecord, isRead: true };
      jest.spyOn(notificationRepository, 'findById').mockResolvedValue(alreadyRead);
      const markSpy = jest.spyOn(notificationRepository, 'markAsRead');

      const res1 = await notificationService.getNotificationById(userId, notificationId);
      const res2 = await notificationService.markAsRead(userId, notificationId);

      expect(res1.isRead).toBe(true);
      expect(res2.isRead).toBe(true);
      expect(markSpy).not.toHaveBeenCalled();
    });

    it('processDomainEvent phủ đầy đủ nhánh fallback khi thiếu field tùy chọn và lỗi DB không phải P2002', async () => {
      jest.spyOn(notificationRepository, 'findByEventAndUser').mockResolvedValue(null);
      jest.spyOn(notificationRepository, 'create').mockImplementation(async (data) => ({
        ...mockNotificationRecord,
        ...data,
      }));

      const fallbackEvents = [
        { event: 'application.status_changed', data: {} },
        { event: 'application.submitted', data: {} },
        { event: 'application.withdrawn', data: {} },
        { event: 'application.reminded', data: {} },
        { event: 'company.verification.status_changed', data: { status: 'VERIFIED' } },
        { event: 'company.verification.status_changed', data: { status: 'ADDITIONAL_INFO_REQUIRED' } },
        { event: 'company.verification.status_changed', data: { status: 'REJECTED' } },
        { event: 'job.auto_hidden', data: {} },
        { event: 'user.status_changed', data: {} },
        { event: 'chat.message_sent', data: {} },
        { event: 'chat.message_sent', data: { senderName: 'A', content: 'x'.repeat(80), conversationId: 'c1' } },
        { event: 'report.resolved', data: {} },
        { event: 'job.report_alert', data: {} },
        { event: 'company.job_posted', data: {} },
        { event: 'unknown.event', data: {} },
      ];

      for (const item of fallbackEvents) {
        await notificationService.processDomainEvent({
          event: item.event,
          recipientId: userId,
          data: item.data,
        });
      }
      expect(notificationRepository.create).toHaveBeenCalledTimes(fallbackEvents.length);

      // job.matched khi không phải môi trường test gọi job-service kiểm tra status
      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      try {
        jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
          ok: true,
          json: async () => ({ data: { status: 'CLOSED' } }),
        });
        const closedRes = await notificationService.processDomainEvent({
          event: 'job.matched',
          recipientId: userId,
          data: { jobId: 'j-closed' },
        });
        expect(closedRes).toBeNull();

        jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
        jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('app service down'));
        const fallbackJobRes = await notificationService.processDomainEvent({
          event: 'job.matched',
          recipientId: userId,
          data: { jobId: 'j-net' },
        });
        expect(fallbackJobRes.duplicate).toBe(false);
      } finally {
        process.env.NODE_ENV = prevEnv;
      }

      // Lỗi DB khác P2002 phải ném tiếp
      jest.spyOn(notificationRepository, 'create').mockRejectedValueOnce(new Error('DB connection lost'));
      await expect(
        notificationService.processDomainEvent({
          eventId: 'evt-err',
          event: 'auth.password_changed',
          recipientId: userId,
          data: {},
        })
      ).rejects.toThrow('DB connection lost');
    });
  });
});

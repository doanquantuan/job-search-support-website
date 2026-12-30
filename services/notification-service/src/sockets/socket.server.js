import { Server } from 'socket.io';
import socketAuthMiddleware from './socket.middleware.js';
import notificationService from '../services/notification.service.js';
import { createCorsOriginValidator } from '../config/env.config.js';

let ioInstance = null;

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: createCorsOriginValidator(),
      credentials: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.userId}`;
    socket.join(userRoom);
    if (socket.userRole === 'ADMIN') {
      socket.join('admin:room');
    }

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Socket.IO] Client đã kết nối: ${socket.id} - Đã tham gia room: ${userRoom}`);
    }

    socket.on('disconnect', () => {
      if (process.env.NODE_ENV !== 'test') {
        console.log(`[Socket.IO] Client đã ngắt kết nối: ${socket.id}`);
      }
    });
  });

  ioInstance = io;
  notificationService.setSocketIO(io);

  return io;
}

export function getIO() {
  return ioInstance;
}

export default {
  initSocketServer,
  getIO,
};

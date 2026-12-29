import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { Server as HttpServer } from 'http';
import { prisma } from './lib/prisma';
import { env } from './config/env';

let socketServer: Server | undefined;

export function createSocketServer(server: HttpServer): Server {
  socketServer = new Server(server, {
    cors: { origin: env.clientOrigin, credentials: true },
  });

  socketServer.use(async (socket, next) => {
    try {
      const token = String(socket.handshake.auth?.token || '');
      const payload = jwt.verify(token, env.jwtSecret) as {
        userId: string;
        sessionId: string;
      };

      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { activeSessionId: true },
      });

      if (!user || user.activeSessionId !== payload.sessionId) {
        next(new Error('SESSION_REPLACED'));
        return;
      }

      socket.data.sessionId = payload.sessionId;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  socketServer.on('connection', socket => {
    socket.join(`session:${socket.data.sessionId}`);
  });

  return socketServer;
}

export function getSocketServer(): Server | undefined {
  return socketServer;
}

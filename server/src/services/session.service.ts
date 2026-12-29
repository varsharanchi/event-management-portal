import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { getSocketServer } from '../socket';

export async function createUserSession(userId: string): Promise<{ token: string; sessionId: string }> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { activeSessionId: true },
  });

  const previousSessionId = user.activeSessionId;
  const sessionId = crypto.randomUUID();

  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId } }),
    prisma.session.create({ data: { id: sessionId, userId } }),
    prisma.user.update({ where: { id: userId }, data: { activeSessionId: sessionId } }),
  ]);

  // Tell the previous browser to sign out straight away.
  if (previousSessionId) {
    getSocketServer()
      ?.to(`session:${previousSessionId}`)
      .emit('session:replaced', {
        message: 'Your account was opened in another browser. You have been signed out.',
      });
  }

  const token = jwt.sign({ userId, sessionId }, env.jwtSecret, {
    expiresIn: '12h',
  });

  return { token, sessionId };
}

export async function endUserSession(userId: string, sessionId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { activeSessionId: true },
  });

  // An older browser must never end the newer browser's session.
  if (user?.activeSessionId !== sessionId) return;

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { activeSessionId: null } }),
    prisma.session.deleteMany({ where: { id: sessionId } }),
  ]);
}

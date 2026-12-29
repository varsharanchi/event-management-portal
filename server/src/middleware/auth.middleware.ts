import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { asyncHandler } from '../utils/asyncHandler';

type TokenPayload = {
  userId: string;
  sessionId: string;
};

export const requireAuth = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');

  if (!token) {
    res.status(401).json({ message: 'Please sign in to continue.' });
    return;
  }

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    res.status(401).json({ message: 'Your login has expired. Please sign in again.' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, role: true, activeSessionId: true },
  });

  if (!user || user.activeSessionId !== payload.sessionId) {
    res.status(401).json({
      message: 'You have signed in from another browser. Please log in again.',
    });
    return;
  }

  req.auth = {
    userId: user.id,
    sessionId: payload.sessionId,
    role: user.role,
  };

  next();
});

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.auth?.role !== 'ADMIN') {
    res.status(403).json({ message: 'You do not have permission to access this page.' });
    return;
  }

  next();
}

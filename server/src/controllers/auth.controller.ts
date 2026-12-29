import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { createUserSession, endUserSession } from '../services/session.service';

const loginSchema = z.object({
  username: z.string().trim().min(3).max(40),
  password: z.string().min(8).max(100),
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      message: 'Please enter a valid username and password.',
      errors: result.error.flatten().fieldErrors,
    });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { username: result.data.username },
  });

  if (!user || !(await bcrypt.compare(result.data.password, user.passwordHash))) {
    res.status(401).json({ message: 'The username or password is incorrect.' });
    return;
  }

  const session = await createUserSession(user.id);

  res.json({
    token: session.token,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, username: true, role: true },
  });

  res.json({ user });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await endUserSession(req.auth!.userId, req.auth!.sessionId);
  res.json({ message: 'You have been signed out.' });
});

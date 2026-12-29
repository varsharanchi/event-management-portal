import { Request, Response } from 'express';
import { unlink } from 'node:fs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { formatDateInTimezone, getEventStatus, isValidTimezone } from '../utils/dateTime';

const eventSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().min(1),
  // Require an explicit timezone offset. This avoids saving ambiguous local times.
  publishAt: z.string().datetime({ offset: true }),
});

function removeFiles(files: Express.Multer.File[]): void {
  files.forEach(file => unlink(file.path, () => undefined));
}

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const parsed = eventSchema.safeParse(req.body);
  const photos = (req.files as Express.Multer.File[] | undefined) || [];

  if (!parsed.success) {
    removeFiles(photos);
    res.status(400).json({
      message: 'Please check the event details and try again.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const category = await prisma.category.findUnique({
    where: { id: parsed.data.categoryId },
    select: { id: true },
  });

  if (!category) {
    removeFiles(photos);
    res.status(400).json({ message: 'Please select an existing category.' });
    return;
  }

  const event = await prisma.event.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      categoryId: parsed.data.categoryId,
      publishAt: new Date(parsed.data.publishAt),
      userId: req.auth!.userId,
      media: {
        create: photos.map(photo => ({
          fileName: photo.originalname,
          filePath: `/uploads/${photo.filename}`,
          mimeType: photo.mimetype,
          size: photo.size,
        })),
      },
    },
    include: { category: true, media: true },
  });

  res.status(201).json({
    event,
    status: getEventStatus(event.publishAt, event.deletedAt),
  });
});

export const listPublishedEvents = asyncHandler(async (req: Request, res: Response) => {
  const timezone = String(req.query.timezone || 'UTC');

  if (!isValidTimezone(timezone)) {
    res.status(400).json({ message: 'Please provide a valid IANA timezone.' });
    return;
  }

  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      publishAt: { lte: new Date() },
    },
    include: {
      category: true,
      media: true,
      user: { select: { username: true } },
    },
    orderBy: { publishAt: 'desc' },
  });

  res.json({
    timezone,
    events: events.map(event => ({
      ...event,
      publishAtLocal: formatDateInTimezone(event.publishAt, timezone),
    })),
  });
});

export const deleteOwnEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
    select: { id: true, userId: true },
  });

  if (!event) {
    res.status(404).json({ message: 'Event not found.' });
    return;
  }

  if (event.userId !== req.auth!.userId && req.auth!.role !== 'ADMIN') {
    res.status(403).json({ message: 'You cannot delete this event.' });
    return;
  }

  await prisma.event.update({
    where: { id: event.id },
    data: { deletedAt: new Date() },
  });

  res.json({ message: 'Event moved to deleted items.' });
});

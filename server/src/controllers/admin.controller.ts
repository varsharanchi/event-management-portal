import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { getEventStatus } from '../utils/dateTime';
import { removeUploadedFiles } from '../utils/files';

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  parentId: z.string().nullable().optional(),
});

export const listAdminEvents = asyncHandler(async (req: Request, res: Response) => {
  const status = String(req.query.status || 'all');

  if (!['all', 'published', 'waiting', 'deleted'].includes(status)) {
    res.status(400).json({ message: 'Please select a valid event status.' });
    return;
  }

  const now = new Date();
  const where =
    status === 'deleted' ? { deletedAt: { not: null } } :
    status === 'published' ? { deletedAt: null, publishAt: { lte: now } } :
    status === 'waiting' ? { deletedAt: null, publishAt: { gt: now } } :
    {};

  const events = await prisma.event.findMany({
    where,
    include: {
      user: { select: { id: true, username: true } },
      category: true,
      media: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    events: events.map(event => ({
      ...event,
      status: getEventStatus(event.publishAt, event.deletedAt),
    })),
  });
});

export const deleteAdminEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await prisma.event.findUnique({
    where: { id: req.params.id },
    include: { media: true },
  });

  if (!event) {
    res.status(404).json({ message: 'Event not found.' });
    return;
  }

  if (req.query.permanent === 'true') {
    await prisma.event.delete({ where: { id: event.id } });
    removeUploadedFiles(event.media.map(media => media.filePath));
    res.json({ message: 'Event permanently deleted.' });
    return;
  }

  await prisma.event.update({
    where: { id: event.id },
    data: { deletedAt: new Date() },
  });

  res.json({ message: 'Event moved to deleted items.' });
});

type CategoryRow = {
  id: string;
  name: string;
  parentId: string | null;
  children: CategoryRow[];
};

function buildCategoryTree(rows: Omit<CategoryRow, 'children'>[]): CategoryRow[] {
  const categories = new Map<string, CategoryRow>(
    rows.map(row => [row.id, { ...row, children: [] }])
  );
  const roots: CategoryRow[] = [];

  categories.forEach(category => {
    const parent = category.parentId ? categories.get(category.parentId) : undefined;
    if (parent) parent.children.push(category);
    else roots.push(category);
  });

  return roots;
}

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await prisma.category.findMany({
    select: { id: true, name: true, parentId: true },
    orderBy: { name: 'asc' },
  });

  res.json({ categories: buildCategoryTree(rows) });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const parsed = categorySchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: 'Category name must contain between 2 and 60 characters.',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  if (parsed.data.parentId) {
    const parent = await prisma.category.findUnique({
      where: { id: parsed.data.parentId },
      select: { id: true },
    });

    if (!parent) {
      res.status(400).json({ message: 'The selected parent category was not found.' });
      return;
    }
  }

  try {
    const category = await prisma.category.create({
      data: { name: parsed.data.name, parentId: parsed.data.parentId || null },
    });
    res.status(201).json({ category });
  } catch {
    res.status(409).json({ message: 'This category already exists at this level.' });
  }
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await prisma.category.findUnique({
    where: { id: req.params.id },
    select: { id: true },
  });

  if (!category) {
    res.status(404).json({ message: 'Category not found.' });
    return;
  }

  const [childCount, eventCount] = await Promise.all([
    prisma.category.count({ where: { parentId: category.id } }),
    prisma.event.count({ where: { categoryId: category.id } }),
  ]);

  if (childCount || eventCount) {
    res.status(409).json({
      message: 'This category is in use. Remove its child categories or events first.',
    });
    return;
  }

  await prisma.category.delete({ where: { id: category.id } });
  res.json({ message: 'Category deleted.' });
});

import { NextFunction, Request, Response } from 'express';
import multer from 'multer';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ message: 'The requested page or API was not found.' });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof multer.MulterError) {
    res.status(400).json({ message: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({
    message: 'Something went wrong. Please try again.',
  });
}

import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export class AppError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    (('type' in err && (err as { type?: string }).type === 'entity.too.large') ||
      ('status' in err && (err as { status?: number }).status === 413))
  ) {
    res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size of 25MB.' });
    return;
  }

  console.error('[SUPSA Server Error]', err);
  res.status(500).json({
    error:
      env.nodeEnv === 'development' && err instanceof Error
        ? err.message
        : 'An unexpected server error occurred.',
  });
}

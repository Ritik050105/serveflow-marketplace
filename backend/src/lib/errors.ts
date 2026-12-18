import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { redactSensitiveData } from './sanitize';

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = 'APP_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  const typedErr = err as { type?: string; status?: number; code?: string; message?: string };

  if (typedErr?.type === 'entity.too.large' || typedErr?.status === 413) {
    res.status(413).json({
      error: 'Request payload exceeds the 100 KB security limit',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if (err instanceof SyntaxError && (typedErr?.type === 'entity.parse.failed' || typedErr?.status === 400)) {
    res.status(400).json({
      error: 'Malformed JSON request body',
      code: 'INVALID_JSON',
    });
    return;
  }

  if (typedErr?.code === 'P2002') {
    res.status(409).json({
      error: 'A record with this unique identifier already exists',
      code: 'UNIQUE_CONFLICT',
    });
    return;
  }

  if (typedErr?.code === 'P2025') {
    res.status(404).json({
      error: 'Requested record was not found',
      code: 'NOT_FOUND',
    });
    return;
  }

  console.error('Unhandled error:', redactSensitiveData({ message: typedErr?.message, code: typedErr?.code }));
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  });
}

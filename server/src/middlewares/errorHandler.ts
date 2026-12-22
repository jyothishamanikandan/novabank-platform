import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiErrorResponse } from '../types/api';
import { AppError } from '../utils/AppError';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    details = err.flatten().fieldErrors;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      message = 'A record with this unique value already exists';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested record was not found';
    } else if (err.code === 'P2003') {
      statusCode = 400;
      message = 'Invalid reference provided';
    }
  } else if (err instanceof Error && env.NODE_ENV !== 'production') {
    message = err.message;
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(`[${req.requestId ?? 'no-id'}]`, err);
  }

  const payload: ApiErrorResponse = {
    success: false,
    message,
    requestId: req.requestId,
  };

  if (details !== undefined) {
    payload.errors = details;
  }

  res.status(statusCode).json(payload);
}

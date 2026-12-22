import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { AppError } from '../utils/AppError';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidatedData<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown,
> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validated: Record<string, unknown> = {};

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        next(new AppError('Request body validation failed', 400, result.error.flatten().fieldErrors));
        return;
      }
      req.body = result.data;
      validated.body = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        next(new AppError('Query parameter validation failed', 400, result.error.flatten().fieldErrors));
        return;
      }
      validated.query = result.data;
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        next(new AppError('Route parameter validation failed', 400, result.error.flatten().fieldErrors));
        return;
      }
      validated.params = result.data;
    }

    // Store validated slices in res.locals for Express 5 compatibility (req.query is read-only getter)
    res.locals.validated = validated;
    next();
  };
}

import type { RequestHandler } from 'express';
import type { AnyZodObject } from 'zod';
import { ValidationError } from '../../../shared/errors';

export const validate = (schema: AnyZodObject): RequestHandler => (req, _res, next) => {
  const parsed = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
    headers: req.headers
  });

  if (!parsed.success) return next(new ValidationError(parsed.error.flatten()));

  req.body = parsed.data.body ?? req.body;
  req.query = parsed.data.query ?? req.query;
  req.params = parsed.data.params ?? req.params;
  next();
};

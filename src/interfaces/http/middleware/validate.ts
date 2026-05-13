import type { NextFunction, Request, Response } from 'express';
import type { AnyZodObject, ZodError, ZodTypeAny } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

export function validate(target: ValidationTarget, schema: AnyZodObject | ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_FAILED',
        correlationId: req.correlationId,
        details: formatZodError(result.error),
      });
      return;
    }

    req[target] = result.data;
    next();
  };
}

function formatZodError(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
}

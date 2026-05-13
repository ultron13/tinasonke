import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../../infrastructure/config/env';

export type AuthRole =
  | 'ADMIN'
  | 'OPS'
  | 'FIELD_AGENT'
  | 'FARMER'
  | 'BUYER'
  | 'DRIVER'
  | 'FINANCE'
  | 'GOVERNMENT_BUYER';

const authPayloadSchema = z.object({
  sub: z.string().min(1),
  organizationId: z.string().optional(),
  roles: z.array(
    z.enum(['ADMIN', 'OPS', 'FIELD_AGENT', 'FARMER', 'BUYER', 'DRIVER', 'FINANCE', 'GOVERNMENT_BUYER']),
  ),
});

export interface AuthenticatedPrincipal {
  userId: string;
  organizationId?: string;
  roles: AuthRole[];
}

declare global {
  namespace Express {
    interface Request {
      principal?: AuthenticatedPrincipal;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization');

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
      correlationId: req.correlationId,
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();

  if (!token) {
    res.status(401).json({
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
      correlationId: req.correlationId,
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    const parsed = authPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      res.status(401).json({
        error: 'Invalid authentication token',
        code: 'AUTH_INVALID',
        correlationId: req.correlationId,
      });
      return;
    }

    req.principal = {
      userId: parsed.data.sub,
      organizationId: parsed.data.organizationId,
      roles: parsed.data.roles,
    };

    next();
  } catch {
    res.status(401).json({
      error: 'Invalid authentication token',
      code: 'AUTH_INVALID',
      correlationId: req.correlationId,
    });
  }
}

export function requireRoles(...allowedRoles: AuthRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.principal) {
      res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
        correlationId: req.correlationId,
      });
      return;
    }

    const allowed = req.principal.roles.some((role) => allowedRoles.includes(role));

    if (!allowed) {
      res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        correlationId: req.correlationId,
      });
      return;
    }

    next();
  };
}

export function requireOrganizationScope(req: Request, res: Response, next: NextFunction): void {
  if (!req.principal?.organizationId) {
    res.status(403).json({
      error: 'Organization scope required',
      code: 'ORG_SCOPE_REQUIRED',
      correlationId: req.correlationId,
    });
    return;
  }

  next();
}

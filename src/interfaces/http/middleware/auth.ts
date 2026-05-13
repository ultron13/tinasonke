import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../../infrastructure/config/env';
import { ForbiddenError, UnauthorizedError } from '../../../shared/errors';

export interface AuthUser {
  sub: string;
  role: string;
  organizationId?: string;
}

export function signTestToken(user: AuthUser): string {
  return jwt.sign(user, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) return next(new UnauthorizedError('Missing bearer token'));

  try {
    const decoded = jwt.verify(header.slice(7), env.JWT_SECRET) as AuthUser;
    (req as any).user = decoded;
    next();
  } catch {
    next(new UnauthorizedError('Invalid bearer token'));
  }
};

export function requireRoles(...roles: string[]): RequestHandler {
  return (req, _res, next) => {
    const user = (req as any).user as AuthUser | undefined;
    if (!user) return next(new UnauthorizedError());
    if (!roles.includes(user.role)) return next(new ForbiddenError());
    next();
  };
}

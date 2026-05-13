import jwt from 'jsonwebtoken';
import { Role } from '../../domain/common/Role';
import { env } from '../config/env';

export interface AuthTokenPayload {
  sub: string;
  role: Role;
  organizationId?: string;
}

export class JwtService {
  sign(payload: AuthTokenPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
  }

  verify(token: string): AuthTokenPayload {
    return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
  }
}

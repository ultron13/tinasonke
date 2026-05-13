import { Role } from '../../domain/common/Role';

declare global {
  namespace Express {
    interface Request {
      correlationId: string;
      user?: {
        id: string;
        role: Role;
        organizationId?: string;
      };
      rawBody?: string;
    }
  }
}

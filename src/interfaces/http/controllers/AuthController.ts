import { Request, Response, NextFunction } from 'express';
import { JwtService } from '../../../infrastructure/auth/JwtService';
import { PasswordHasher } from '../../../infrastructure/auth/PasswordHasher';
import { UnauthorizedError } from '../../../shared/errors';
import { Role } from '../../../domain/common/Role';

interface DemoUser {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  organizationId?: string;
}

export class AuthController {
  private users: DemoUser[] = [];

  constructor(private readonly jwt = new JwtService(), private readonly hasher = new PasswordHasher()) {}

  async seedDemoUsers(): Promise<void> {
    if (this.users.length > 0) return;
    this.users.push(
      {
        id: 'user-ops',
        email: 'ops@farmconnect.test',
        passwordHash: await this.hasher.hash('Password123!'),
        role: 'OPS',
        organizationId: 'platform'
      },
      {
        id: 'user-buyer',
        email: 'buyer@farmconnect.test',
        passwordHash: await this.hasher.hash('Password123!'),
        role: 'BUYER',
        organizationId: 'buyer-org'
      }
    );
  }

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.seedDemoUsers();
      const { email, password } = req.body as { email: string; password: string };
      const user = this.users.find((item) => item.email === email);
      if (!user || !(await this.hasher.compare(password, user.passwordHash))) {
        throw new UnauthorizedError('Invalid credentials');
      }

      res.json({
        token: this.jwt.sign({ sub: user.id, role: user.role, organizationId: user.organizationId }),
        user: { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId },
        correlationId: req.correlationId
      });
    } catch (error) {
      next(error);
    }
  };
}

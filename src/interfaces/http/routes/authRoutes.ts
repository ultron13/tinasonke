import { Router } from 'express';
import { z } from 'zod';
import { AuthController } from '../controllers/AuthController';
import { validate } from '../middleware/validate';

const controller = new AuthController();
export const authRoutes = Router();

authRoutes.post(
  '/auth/login',
  validate(
    z.object({
      email: z.string().email(),
      password: z.string().min(8)
    })
  ),
  controller.login
);

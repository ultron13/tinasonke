import { Router } from 'express';
import { HealthController } from '../controllers/HealthController';

const controller = new HealthController();
export const healthRoutes = Router();

healthRoutes.get('/health', controller.getHealth);

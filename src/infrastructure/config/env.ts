import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1).default('postgresql://farmconnect:farmconnect@localhost:5432/farmconnect?schema=public'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32).default('test-secret-test-secret-test-secret-32'),
  JWT_EXPIRES_IN: z.string().default('1h'),
  CORS_ORIGIN: z.string().default('*'),
  WHATSAPP_WEBHOOK_SECRET: z.string().min(1).default('test-whatsapp-secret'),
  PAYMENT_WEBHOOK_SECRET: z.string().min(1).default('test-payment-secret'),
  WHATSAPP_SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(1800),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  LOG_LEVEL: z.string().default('info')
});

export const env = schema.parse(process.env);

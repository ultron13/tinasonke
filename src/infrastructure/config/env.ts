import { z } from 'zod';

const booleanFromString = z
  .union([z.boolean(), z.string()])
  .optional()
  .default('false')
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1h'),

  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  BASE_URL: z.string().url().default('http://localhost:3000'),
  PUBLIC_WEB_URL: z.string().url().default('http://localhost:3000'),

  WHATSAPP_SESSION_TTL_SECONDS: z.coerce.number().int().min(60).max(604800).default(3600),
  WHATSAPP_PROVIDER: z.enum(['mock', 'twilio', 'clickatell']).default('mock'),
  WHATSAPP_WEBHOOK_SECRET: z.string().optional(),

  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_WHATSAPP_FROM: z.string().optional(),
  CLICKATELL_API_KEY: z.string().optional(),

  PSP_PROVIDER: z.enum(['mock']).default('mock'),
  PSP_API_KEY: z.string().optional(),
  PSP_WEBHOOK_SECRET: z.string().optional(),

  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_BASE_URL: z.string().url().optional(),

  DEFAULT_CORRIDOR: z.string().default('LIMPOPO_TO_GAUTENG'),
  DEFAULT_PRODUCT: z.string().default('TOMATOES'),
  MINIMUM_VIABLE_LOAD_KG: z.coerce.number().positive().default(500),
  MAX_SUPPLIERS_PER_BATCH: z.coerce.number().int().min(1).max(10).default(5),
  TOMATO_MAX_TRANSIT_HOURS: z.coerce.number().positive().default(36),
  SPOILAGE_PROBABILITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.2),

  METRICS_ENABLED: booleanFromString,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');

  throw new Error(`Invalid environment configuration: ${formatted}`);
}

export const env = Object.freeze(parsed.data);

export type AppEnv = typeof env;

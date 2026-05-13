import pino from 'pino';
import { env } from '../config/env';

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'headers.authorization',
      'headers.cookie',
      'password',
      'token',
      'accessToken',
      'refreshToken',
      'JWT_SECRET',
      'SESSION_SECRET',
      'TWILIO_AUTH_TOKEN',
      'PSP_API_KEY',
      'R2_SECRET_ACCESS_KEY',
      '*.password',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'farmconnect-sa',
    environment: env.NODE_ENV,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

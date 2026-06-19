'use strict';

require('dotenv').config();

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

const env = {
  port: toInt(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jmc_hris',
    connectionLimit: toInt(process.env.DB_CONNECTION_LIMIT, 10),
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
    accessTtl: process.env.JWT_ACCESS_TTL || '10m',
  },

  session: {
    idleSeconds: toInt(process.env.SESSION_IDLE_SECONDS, 180),
    rememberMeDays: toInt(process.env.REMEMBER_ME_DAYS, 30),
  },

  otp: {
    length: toInt(process.env.OTP_LENGTH, 4),
    ttlSeconds: toInt(process.env.OTP_TTL_SECONDS, 180),
  },

  captcha: {
    ttlSeconds: toInt(process.env.CAPTCHA_TTL_SECONDS, 300),
  },

  mail: {
    host: process.env.SMTP_HOST || '',
    port: toInt(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    from: process.env.MAIL_FROM || 'JMC HRIS <no-reply@jmc.local>',
  },

  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  seedDefaultPassword: process.env.SEED_DEFAULT_PASSWORD || 'Admin#123',
};

module.exports = env;

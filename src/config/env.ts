import 'dotenv/config';

type NodeEnv = 'development' | 'test' | 'production';

interface EnvConfig {
  NODE_ENV: NodeEnv;
  PORT: number;
  CORS_ORIGIN: string;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  PAYMENT_GATEWAY_URL?: string;
  PAYMENT_GATEWAY_API_KEY?: string;
  PAYMENT_GATEWAY_WEBHOOK_SECRET?: string;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function parseNodeEnv(value: string | undefined): NodeEnv {
  if (value === 'production' || value === 'test' || value === 'development') {
    return value;
  }
  return 'development';
}

function parsePort(value: string | undefined): number {
  const port = Number(value ?? 3333);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${value}`);
  }
  return port;
}

function loadEnv(): EnvConfig {
  const nodeEnv = parseNodeEnv(process.env.NODE_ENV);
  const jwtSecret = required('JWT_SECRET');

  if (nodeEnv === 'production' && jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long in production');
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: parsePort(process.env.PORT),
    CORS_ORIGIN: optional('CORS_ORIGIN') ?? 'http://localhost:3000',
    DATABASE_URL: required('DATABASE_URL'),
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: optional('JWT_EXPIRES_IN') ?? '1d',
    PAYMENT_GATEWAY_URL: optional('PAYMENT_GATEWAY_URL'),
    PAYMENT_GATEWAY_API_KEY: optional('PAYMENT_GATEWAY_API_KEY'),
    PAYMENT_GATEWAY_WEBHOOK_SECRET: optional('PAYMENT_GATEWAY_WEBHOOK_SECRET'),
  };
}

export const env = loadEnv();

import "dotenv/config";

export type NodeEnv = "development" | "test" | "production";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parsePort(value: string | undefined): number {
  const port = Number(value ?? 3333);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value: ${value}`);
  }
  return port;
}

function parsePositiveInt(name: string, value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid ${name} value: ${value}`);
  }
  return parsed;
}

function parseDurationSeconds(name: string, value: string): number {
  if (/^\d+$/.test(value)) {
    const seconds = Number(value);
    if (seconds > 0) {
      return seconds;
    }
  }

  const match = /^(\d+)([smhd])$/.exec(value);
  if (match) {
    const amount = Number(match[1]);
    const unit = match[2];
    const multiplier = unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86400;

    if (amount > 0) {
      return amount * multiplier;
    }
  }

  throw new Error(`Invalid ${name} value: ${value}`);
}

function parseNodeEnv(value: string | undefined): NodeEnv {
  if (value === "production" || value === "test" || value === "development") {
    return value;
  }
  return "development";
}

function parseBoolean(name: string, value: string | undefined, fallback: boolean): boolean {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) {
    return fallback;
  }
  if (normalized === "true") {
    return true;
  }
  if (normalized === "false") {
    return false;
  }
  throw new Error(`Invalid ${name} value: ${value}`);
}

const nodeEnv = parseNodeEnv(process.env.NODE_ENV);
const corsOriginValue = process.env.CORS_ORIGIN?.trim();
const paymentSimulationEnabled = parseBoolean(
  "PAYMENT_SIMULATION_ENABLED",
  process.env.PAYMENT_SIMULATION_ENABLED,
  false,
);

if (nodeEnv === "production" && !corsOriginValue) {
  throw new Error("Missing required environment variable: CORS_ORIGIN");
}

if (nodeEnv === "production" && paymentSimulationEnabled) {
  throw new Error("PAYMENT_SIMULATION_ENABLED must be false in production");
}

const corsOrigins = (corsOriginValue ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim() || "1h";

export const env = Object.freeze({
  NODE_ENV: nodeEnv,
  PORT: parsePort(process.env.PORT),
  CORS_ORIGINS: corsOrigins,
  PAYLOAD_LIMIT: process.env.PAYLOAD_LIMIT?.trim() || "1mb",
  RATE_LIMIT_WINDOW_MS: parsePositiveInt(
    "RATE_LIMIT_WINDOW_MS",
    process.env.RATE_LIMIT_WINDOW_MS,
    15 * 60 * 1000,
  ),
  RATE_LIMIT_MAX: parsePositiveInt(
    "RATE_LIMIT_MAX",
    process.env.RATE_LIMIT_MAX,
    nodeEnv === "production" ? 100 : 1000,
  ),
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: jwtExpiresIn,
  JWT_EXPIRES_IN_SECONDS: parseDurationSeconds("JWT_EXPIRES_IN", jwtExpiresIn),
  BOOKING_PROCESSING_DELAY_MS: parsePositiveInt(
    "BOOKING_PROCESSING_DELAY_MS",
    process.env.BOOKING_PROCESSING_DELAY_MS,
    15_000,
  ),
  BOOKING_PAYMENT_TIMEOUT_MS: parsePositiveInt(
    "BOOKING_PAYMENT_TIMEOUT_MS",
    process.env.BOOKING_PAYMENT_TIMEOUT_MS,
    15 * 60 * 1000,
  ),
  BOOKING_EXPIRATION_INTERVAL_MS: parsePositiveInt(
    "BOOKING_EXPIRATION_INTERVAL_MS",
    process.env.BOOKING_EXPIRATION_INTERVAL_MS,
    60_000,
  ),
  PAYMENT_GATEWAY_URL:
    process.env.PAYMENT_GATEWAY_URL?.trim() || "https://www.juntosefaz.com.br/gateway/api/v1",
  PAYMENT_GATEWAY_API_KEY: process.env.PAYMENT_GATEWAY_API_KEY?.trim() || "",
  PAYMENT_GATEWAY_WEBHOOK_SECRET: process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET?.trim() || undefined,
  PAYMENT_GATEWAY_TIMEOUT_MS: parsePositiveInt(
    "PAYMENT_GATEWAY_TIMEOUT_MS",
    process.env.PAYMENT_GATEWAY_TIMEOUT_MS,
    10_000,
  ),
  PAYMENT_SIMULATION_ENABLED: paymentSimulationEnabled,
});

export function assertPaymentGatewayConfigured(): void {
  if (!env.PAYMENT_GATEWAY_URL || !env.PAYMENT_GATEWAY_API_KEY) {
    throw new Error("Missing required environment variable: PAYMENT_GATEWAY_API_KEY");
  }
}

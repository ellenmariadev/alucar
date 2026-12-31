export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_REQUIRED"
  | "FORBIDDEN"
  | "RESOURCE_NOT_FOUND"
  | "RESOURCE_CONFLICT"
  | "CONSTRAINT_VIOLATION"
  | "INVALID_JSON"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMIT_EXCEEDED"
  | "CORS_ORIGIN_NOT_ALLOWED"
  | "DATABASE_UNAVAILABLE"
  | "INVALID_STATUS_TRANSITION"
  | "PAYMENT_GATEWAY_ERROR"
  | "PAYMENT_GATEWAY_UNAVAILABLE"
  | "PAYMENT_GATEWAY_TIMEOUT"
  | "PAYMENT_GATEWAY_INVALID_RESPONSE"
  | "PAYMENT_SIMULATION_DISABLED"
  | "INTERNAL_SERVER_ERROR";

export interface ErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: ErrorDetail[];
  readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ErrorDetail[],
    isOperational = true,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
  }
}

export function badRequest(message = "Bad request", details?: ErrorDetail[]): AppError {
  return new AppError(400, "BAD_REQUEST", message, details);
}

export function validationError(details: ErrorDetail[], message = "Validation failed"): AppError {
  return new AppError(400, "VALIDATION_ERROR", message, details);
}

export function unauthorized(message = "Authentication required"): AppError {
  return new AppError(401, "AUTHENTICATION_REQUIRED", message);
}

export function forbidden(message = "Access denied"): AppError {
  return new AppError(403, "FORBIDDEN", message);
}

export function notFound(message = "Resource not found"): AppError {
  return new AppError(404, "RESOURCE_NOT_FOUND", message);
}

export function conflict(message = "Resource already exists"): AppError {
  return new AppError(409, "RESOURCE_CONFLICT", message);
}

export function internalError(message = "Internal server error"): AppError {
  return new AppError(500, "INTERNAL_SERVER_ERROR", message, undefined, false);
}

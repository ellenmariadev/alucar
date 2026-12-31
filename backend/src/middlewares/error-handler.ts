import type { ErrorRequestHandler } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { AppError, type ErrorCode, type ErrorDetail } from "../utils/app-error.js";
import { logger } from "../utils/logger.js";

interface NormalizedError {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: ErrorDetail[];
  logLevel: "warn" | "error";
}

function isHttpError(error: unknown): error is { status: number; type?: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  );
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      details: error.details,
      logLevel: error.statusCode >= 500 ? "error" : "warn",
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return {
          statusCode: 409,
          code: "RESOURCE_CONFLICT",
          message: "Resource already exists",
          logLevel: "warn",
        };
      case "P2025":
        return {
          statusCode: 404,
          code: "RESOURCE_NOT_FOUND",
          message: "Resource not found",
          logLevel: "warn",
        };
      case "P2003":
        return {
          statusCode: 409,
          code: "CONSTRAINT_VIOLATION",
          message: "Resource violates a data constraint",
          logLevel: "warn",
        };
      case "P2000":
        return {
          statusCode: 400,
          code: "BAD_REQUEST",
          message: "Invalid data provided",
          logLevel: "warn",
        };
      default:
        return {
          statusCode: 500,
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
          logLevel: "error",
        };
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid request data",
      logLevel: "warn",
    };
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return {
      statusCode: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "Database unavailable",
      logLevel: "error",
    };
  }

  if (isHttpError(error)) {
    if (error.status === 413) {
      return {
        statusCode: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "Request payload too large",
        logLevel: "warn",
      };
    }

    if (error.status === 400 && error.type === "entity.parse.failed") {
      return {
        statusCode: 400,
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
        logLevel: "warn",
      };
    }
  }

  return {
    statusCode: 500,
    code: "INTERNAL_SERVER_ERROR",
    message: "Internal server error",
    logLevel: "error",
  };
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const normalized = normalizeError(err);
  const errorObject = err instanceof Error ? err : new Error(String(err));

  const logContext = {
    method: req.method,
    path: req.originalUrl,
    statusCode: normalized.statusCode,
    code: normalized.code,
    errorName: errorObject.name,
    errorMessage: errorObject.message,
    stack: errorObject.stack,
  };

  if (normalized.logLevel === "error") {
    logger.error("Request failed", logContext);
  } else {
    logger.warn("Request rejected", logContext);
  }

  res.status(normalized.statusCode).json({
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details ? { details: normalized.details } : {}),
    },
  });
};

import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { validationError, type ErrorDetail } from "../utils/app-error.js";

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export interface ValidatedPayload<TBody = unknown, TParams = unknown, TQuery = unknown> {
  body?: TBody;
  params?: TParams;
  query?: TQuery;
}

export type ValidatedRequest<TBody = unknown, TParams = unknown, TQuery = unknown> = Request & {
  validated: ValidatedPayload<TBody, TParams, TQuery>;
};

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: ErrorDetail[] = [];
    const parsed: ValidatedPayload = {};

    for (const key of ["body", "params", "query"] as const) {
      const schema = schemas[key];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[key]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: [key, ...issue.path].join("."),
            message: issue.message,
          });
        }
        continue;
      }

      parsed[key] = result.data;
    }

    if (details.length > 0) {
      next(validationError(details));
      return;
    }

    req.validated = parsed;
    next();
  };
}

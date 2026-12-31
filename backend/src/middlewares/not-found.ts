import type { NextFunction, Request, Response } from "express";
import { notFound } from "../utils/app-error.js";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

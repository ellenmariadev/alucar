import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser as getUser } from "../services/auth.service.js";
import { verifyAccessToken } from "../services/jwt.service.js";
import { unauthorized } from "../utils/app-error.js";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authorization = req.headers.authorization;
    if (!authorization) {
      throw unauthorized("Authentication required");
    }

    const parts = authorization.trim().split(/\s+/);
    const [scheme, token] = parts;

    if (scheme?.toLowerCase() !== "bearer" || !token || parts.length !== 2) {
      throw unauthorized("Invalid authorization header");
    }

    const payload = verifyAccessToken(token);
    const user = await getUser(payload.sub);
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

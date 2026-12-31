import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { unauthorized } from "../utils/app-error.js";

export interface AccessTokenPayload {
  sub: string;
  iat: number;
  exp: number;
}

export interface GeneratedAccessToken {
  accessToken: string;
  expiresIn: number;
}

export function generateAccessToken(userId: string): GeneratedAccessToken {
  const accessToken = jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  });

  return {
    accessToken,
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (typeof decoded === "string" || typeof decoded.sub !== "string") {
      throw new Error("Invalid token payload");
    }

    return {
      sub: decoded.sub,
      iat: decoded.iat ?? 0,
      exp: decoded.exp ?? 0,
    };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw unauthorized("Token expired");
    }

    throw unauthorized("Invalid token");
  }
}

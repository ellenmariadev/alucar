import cors from "cors";
import express from "express";
import type { Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { setupSwagger } from "./docs/swagger.config.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { routes } from "./routes/index.js";
import { AppError } from "./utils/app-error.js";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  setupSwagger(app);
  app.set("trust proxy", env.NODE_ENV === "production" ? 1 : false);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new AppError(403, "CORS_ORIGIN_NOT_ALLOWED", "Origin not allowed by CORS policy"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
    }),
  );

  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => env.NODE_ENV === "test",
      handler: (_req, res) => {
        res.status(429).json({
          success: false,
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests, please try again later",
          },
        });
      },
    }),
  );

  app.use(express.json({ limit: env.PAYLOAD_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: env.PAYLOAD_LIMIT }));

  app.use(routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

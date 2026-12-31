import type { Express } from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { paths } from "./swagger.paths.js";
import { responses, schemas } from "./swagger.schemas.js";

const docsCsp = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      fontSrc: ["'self'", "data:"],
    },
  },
});

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "ALUCAR API",
    version: "1.0.0",
    description:
      "REST API for the ALUCAR vehicle rental and payment platform. Includes JWT authentication, vehicle discovery and availability, booking lifecycle, and PIX payment integration with the Juntos se Faz sandbox. The backend delegates payment operations to the gateway and persists every result in PostgreSQL; sandbox PIX codes are demonstrative and not for real payment.",
    contact: { name: "ALUCAR" },
  },
  servers: [
    { url: "/", description: "Current host" },
    { url: "http://localhost:3333", description: "Local development" },
  ],
  tags: [
    { name: "Health", description: "Service health check" },
    { name: "Auth", description: "User registration, login and authenticated profile" },
    { name: "Vehicles", description: "Vehicle listing, search, details and availability" },
    { name: "Bookings", description: "Booking creation, history, details and cancellation" },
    {
      name: "Payments",
      description: "PIX payment creation, consultation, sandbox actions, cancellation and refund",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description:
          "JWT access token returned by POST /api/v1/auth/login. Send it as: Authorization: Bearer <token>.",
      },
    },
    schemas,
    responses,
  },
  paths,
};

export function setupSwagger(app: Express): void {
  app.get("/api/docs.json", (_req, res) => {
    res.status(200).json(openApiSpec);
  });

  app.use(
    "/api/docs",
    docsCsp,
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: "ALUCAR API Docs",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    }),
  );
}

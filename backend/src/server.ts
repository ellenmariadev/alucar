import { createApp } from "./app.js";
import { assertPaymentGatewayConfigured, env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/prisma.js";
import { startBookingExpirationJob } from "./jobs/booking-expiration.job.js";

async function startServer(): Promise<void> {
  try {
    assertPaymentGatewayConfigured();
  } catch (error) {
    console.error("Invalid payment gateway configuration:", error);
    process.exit(1);
  }

  try {
    await connectDatabase();
    console.log("Database connected");
  } catch (error) {
    console.error("Failed to connect to database:", error);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }

  const stopExpirationJob = startBookingExpirationJob();
  const app = createApp();
  const server = app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
  });

  let shuttingDown = false;

  const shutdown = (signal: NodeJS.Signals): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    stopExpirationJob();
    console.log(`Received ${signal}. Shutting down...`);

    server.close((error) => {
      if (error) {
        console.error("Error closing HTTP server:", error);
      }

      void disconnectDatabase()
        .catch((disconnectError: unknown) => {
          console.error("Error disconnecting from database:", disconnectError);
        })
        .finally(() => {
          process.exit(error ? 1 : 0);
        });
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

void startServer();

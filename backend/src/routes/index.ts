import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import { bookingRouter } from "./booking.routes.js";
import { healthRouter } from "./health.routes.js";
import { paymentRouter } from "./payment.routes.js";
import { vehicleRouter } from "./vehicle.routes.js";

export const routes = Router();

routes.use("/health", healthRouter);
routes.use("/api/v1/auth", authRouter);
routes.use("/api/v1/vehicles", vehicleRouter);
routes.use("/api/v1/bookings", bookingRouter);
routes.use("/api/v1/payments", paymentRouter);

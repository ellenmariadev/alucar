import { Router } from "express";
import { cancel, create, detail, list } from "../controllers/booking.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import {
  bookingFiltersQuerySchema,
  bookingParamSchema,
  createBookingSchema,
} from "../validators/booking.validator.js";

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.post("/", validate({ body: createBookingSchema }), create);
bookingRouter.get("/", validate({ query: bookingFiltersQuerySchema }), list);
bookingRouter.get("/:bookingId", validate({ params: bookingParamSchema }), detail);
bookingRouter.patch("/:bookingId/cancel", validate({ params: bookingParamSchema }), cancel);

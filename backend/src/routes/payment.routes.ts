import { Router } from "express";
import { cancel, create, detail, refund, simulate } from "../controllers/payment.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import {
  createPaymentSchema,
  paymentParamSchema,
  simulatePaymentSchema,
} from "../validators/payment.validator.js";

export const paymentRouter = Router();

paymentRouter.use(authenticate);

paymentRouter.post("/", validate({ body: createPaymentSchema }), create);
paymentRouter.get("/:paymentId", validate({ params: paymentParamSchema }), detail);
paymentRouter.patch("/:paymentId/cancel", validate({ params: paymentParamSchema }), cancel);
paymentRouter.post("/:paymentId/refund", validate({ params: paymentParamSchema }), refund);
paymentRouter.post(
  "/:paymentId/simulate",
  validate({ params: paymentParamSchema, body: simulatePaymentSchema }),
  simulate,
);

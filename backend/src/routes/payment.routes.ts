import { Router } from "express";
import {
  approve,
  cancel,
  create,
  decline,
  detail,
  refund,
} from "../controllers/payment.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import { createPaymentSchema, paymentParamSchema } from "../validators/payment.validator.js";

export const paymentRouter = Router();

paymentRouter.use(authenticate);

paymentRouter.post("/", validate({ body: createPaymentSchema }), create);
paymentRouter.get("/:paymentId", validate({ params: paymentParamSchema }), detail);
paymentRouter.post("/:paymentId/approve", validate({ params: paymentParamSchema }), approve);
paymentRouter.post("/:paymentId/decline", validate({ params: paymentParamSchema }), decline);
paymentRouter.post("/:paymentId/cancel", validate({ params: paymentParamSchema }), cancel);
paymentRouter.post("/:paymentId/refund", validate({ params: paymentParamSchema }), refund);

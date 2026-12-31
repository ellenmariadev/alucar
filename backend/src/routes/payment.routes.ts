import { Router } from "express";
import { cancel, create, detail, refund } from "../controllers/payment.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import { createPaymentSchema, paymentParamSchema } from "../validators/payment.validator.js";

export const paymentRouter = Router();

paymentRouter.use(authenticate);

paymentRouter.post("/", validate({ body: createPaymentSchema }), create);
paymentRouter.get("/:paymentId", validate({ params: paymentParamSchema }), detail);
paymentRouter.patch("/:paymentId/cancel", validate({ params: paymentParamSchema }), cancel);
paymentRouter.post("/:paymentId/refund", validate({ params: paymentParamSchema }), refund);

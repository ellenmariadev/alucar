import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/authorize.js";
import type { ValidatedRequest } from "../middlewares/validate.js";
import {
  cancelPayment,
  createPayment,
  getPaymentDetails,
  refundPayment,
  simulatePayment,
} from "../services/payment.service.js";
import type {
  CreatePaymentInput,
  PaymentParams,
  SimulatePaymentInput,
} from "../validators/payment.validator.js";

export async function create(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { body } = (req as ValidatedRequest<CreatePaymentInput>).validated;
  const idempotencyKey = req.header("idempotency-key");

  const result = await createPayment(
    user.id,
    body as CreatePaymentInput,
    idempotencyKey ?? undefined,
  );

  res.status(result.created ? 201 : 200).json({
    success: true,
    data: result.payment,
  });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params } = (req as ValidatedRequest<unknown, PaymentParams>).validated;
  const payment = await getPaymentDetails(user.id, (params as PaymentParams).paymentId);

  res.status(200).json({
    success: true,
    data: payment,
  });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params } = (req as ValidatedRequest<unknown, PaymentParams>).validated;
  const payment = await cancelPayment(user.id, (params as PaymentParams).paymentId);

  res.status(200).json({
    success: true,
    data: payment,
  });
}

export async function refund(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params } = (req as ValidatedRequest<unknown, PaymentParams>).validated;
  const payment = await refundPayment(user.id, (params as PaymentParams).paymentId);

  res.status(200).json({
    success: true,
    data: payment,
  });
}

export async function simulate(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params, body } = (req as ValidatedRequest<SimulatePaymentInput, PaymentParams>).validated;
  const payment = await simulatePayment(
    user.id,
    (params as PaymentParams).paymentId,
    (body as SimulatePaymentInput).action,
  );

  res.status(200).json({
    success: true,
    data: payment,
  });
}

import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/authorize.js";
import type { ValidatedRequest } from "../middlewares/validate.js";
import { loginUser, registerUser } from "../services/auth.service.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";

export async function register(req: Request, res: Response): Promise<void> {
  const { body } = (req as ValidatedRequest<RegisterInput>).validated;
  const user = await registerUser(body as RegisterInput);

  res.status(201).json({
    success: true,
    data: user,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { body } = (req as ValidatedRequest<LoginInput>).validated;
  const result = await loginUser(body as LoginInput);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export function me(req: Request, res: Response): void {
  const user = getAuthenticatedUser(req);

  res.status(200).json({
    success: true,
    data: user,
  });
}

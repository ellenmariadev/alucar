import { Prisma } from "../generated/prisma/client.js";
import { conflict, unauthorized } from "../utils/app-error.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  createPublicUser,
  findPublicUserById,
  findUserByEmail,
} from "../repositories/user.repository.js";
import type { AuthenticatedUser, UserPublicData } from "../types/auth.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";
import { generateAccessToken } from "./jwt.service.js";

export interface LoginResult {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: UserPublicData;
}

export async function registerUser(input: RegisterInput): Promise<UserPublicData> {
  const existingUser = await findUserByEmail(input.email);
  if (existingUser) {
    throw conflict("Email already registered");
  }

  const passwordHash = await hashPassword(input.password);

  try {
    return await createPublicUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Email already registered");
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw unauthorized("Invalid email or password");
  }

  const passwordMatches = await verifyPassword(user.passwordHash, input.password);
  if (!passwordMatches) {
    throw unauthorized("Invalid email or password");
  }

  const { accessToken, expiresIn } = generateAccessToken(user.id);

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}

export async function getAuthenticatedUser(userId: string): Promise<AuthenticatedUser> {
  const user = await findPublicUserById(userId);
  if (!user) {
    throw unauthorized("Authenticated user not found");
  }
  return user;
}

import { prisma } from "../config/prisma.js";

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
} as const;

const authenticatedUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const;

export function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
  });
}

export function findPublicUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: authenticatedUserSelect,
  });
}

export function createPublicUser(data: { name: string; email: string; passwordHash: string }) {
  return prisma.user.create({
    data,
    select: publicUserSelect,
  });
}

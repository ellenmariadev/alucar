import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

export const vehiclePublicSelect = {
  id: true,
  brand: true,
  model: true,
  year: true,
  dailyRate: true,
  description: true,
  imageUrl: true,
  location: true,
} as const;

export interface VehicleListFilters {
  search?: string;
  brand?: string;
  model?: string;
  location?: string;
  year?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "price" | "year";
  order: "asc" | "desc";
  page: number;
  limit: number;
}

export function findManyVehicles(filters: VehicleListFilters) {
  const where: Prisma.VehicleWhereInput = {};

  if (filters.search) {
    const search = filters.search;
    where.OR = [
      { brand: { contains: search, mode: "insensitive" } },
      { model: { contains: search, mode: "insensitive" } },
    ];
  }

  if (filters.brand) {
    where.brand = { equals: filters.brand, mode: "insensitive" };
  }

  if (filters.model) {
    where.model = { equals: filters.model, mode: "insensitive" };
  }

  if (filters.location) {
    where.location = { equals: filters.location, mode: "insensitive" };
  }

  if (filters.year !== undefined) {
    where.year = filters.year;
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.dailyRate = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  const primaryOrder: Prisma.VehicleOrderByWithRelationInput =
    filters.sortBy === "price"
      ? { dailyRate: filters.order }
      : filters.sortBy === "year"
        ? { year: filters.order }
        : { createdAt: "desc" };

  const orderBy: Prisma.VehicleOrderByWithRelationInput[] = [primaryOrder, { id: "asc" }];
  const skip = (filters.page - 1) * filters.limit;

  return Promise.all([
    prisma.vehicle.findMany({
      where,
      orderBy,
      skip,
      take: filters.limit,
      select: vehiclePublicSelect,
    }),
    prisma.vehicle.count({ where }),
  ]);
}

export function findPublicVehicleById(id: string) {
  return prisma.vehicle.findUnique({
    where: { id },
    select: vehiclePublicSelect,
  });
}

export type VehicleRecord = Awaited<ReturnType<typeof findManyVehicles>>[0][number];

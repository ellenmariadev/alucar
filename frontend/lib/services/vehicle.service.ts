import { API_V1_URL } from "@/lib/config/api";
import type { VehicleList, VehicleListQuery } from "@/lib/types/vehicle";

interface ApiErrorBody {
  code: string;
  message: string;
}

type VehicleListEnvelope =
  ({ success: true } & VehicleList) | { success: false; error: ApiErrorBody };

export class VehicleApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "VehicleApiError";
  }
}

export async function getVehicles(
  { page, limit, search, location }: VehicleListQuery,
  signal?: AbortSignal,
): Promise<VehicleList> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) {
    query.set("search", search);
  }

  if (location) {
    query.set("location", location);
  }

  let response: Response;

  try {
    response = await fetch(`${API_V1_URL}/vehicles?${query.toString()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new VehicleApiError(
      "Unable to load the vehicle catalog. Check your connection and try again.",
      0,
      "NETWORK_ERROR",
    );
  }

  const body = (await response.json().catch(() => null)) as VehicleListEnvelope | null;

  if (!response.ok || !body || body.success === false) {
    const error = body && body.success === false ? body.error : undefined;
    throw new VehicleApiError(
      error?.message ?? "Unable to load the vehicle catalog. Please try again.",
      response.status,
      error?.code,
    );
  }

  return { data: body.data, meta: body.meta };
}

export async function getVehicleLocations(signal?: AbortSignal): Promise<string[]> {
  const firstPage = await getVehicles({ page: 1, limit: 100 }, signal);
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.meta.totalPages - 1) }, (_, index) =>
      getVehicles({ page: index + 2, limit: 100 }, signal),
    ),
  );
  const vehicles = [firstPage, ...remainingPages].flatMap((page) => page.data);

  return [...new Set(vehicles.map((vehicle) => vehicle.location.trim()).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
}

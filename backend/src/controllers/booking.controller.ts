import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/authorize.js";
import type { ValidatedRequest } from "../middlewares/validate.js";
import {
  cancelBooking,
  createBooking,
  getBookingDetails,
  listUserBookings,
} from "../services/booking.service.js";
import type {
  BookingFiltersQuery,
  BookingParams,
  CreateBookingInput,
} from "../validators/booking.validator.js";

export async function create(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { body } = (req as ValidatedRequest<CreateBookingInput>).validated;
  const booking = await createBooking(user.id, body as CreateBookingInput);

  res.status(201).json({
    success: true,
    data: booking,
  });
}

export async function list(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { query } = (req as ValidatedRequest<unknown, unknown, BookingFiltersQuery>).validated;
  const result = await listUserBookings(user.id, query as BookingFiltersQuery);

  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params } = (req as ValidatedRequest<unknown, BookingParams>).validated;
  const booking = await getBookingDetails(user.id, (params as BookingParams).bookingId);

  res.status(200).json({
    success: true,
    data: booking,
  });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const user = getAuthenticatedUser(req);
  const { params } = (req as ValidatedRequest<unknown, BookingParams>).validated;
  const booking = await cancelBooking(user.id, (params as BookingParams).bookingId);

  res.status(200).json({
    success: true,
    data: booking,
  });
}

"use server";

import { publishingAction } from "@/features/auth/protected-action";
import { BookRoomSchema, CancelBookingSchema, CancelOwnBookingSchema } from "./schemas";
import { bookRoomService, cancelBookingService, cancelOwnBookingService } from "./service";

// The public schedule shows the hours that groups have, so each change drops its cached copy.

export const bookRoom = publishingAction(null, BookRoomSchema, (booking, { user }) =>
  bookRoomService(booking, user.id),
);

export const cancelOwnBooking = publishingAction(
  null,
  CancelOwnBookingSchema,
  ({ bookingId }, { user }) => cancelOwnBookingService(bookingId, user.id),
);

export const cancelBooking = publishingAction(
  "shift.take",
  CancelBookingSchema,
  (input, { user }) => cancelBookingService(input, user.id),
);

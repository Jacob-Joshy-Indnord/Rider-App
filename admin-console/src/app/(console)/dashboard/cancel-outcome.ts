export type CancelOutcome =
  | { status: "cancelled"; departureId: string; cancelledBookings: number; ridersNotified: number }
  | { status: "error"; message: string };

export type CancelDepartureAction = (departureId: string) => Promise<CancelOutcome>;

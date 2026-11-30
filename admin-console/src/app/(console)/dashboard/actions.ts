"use server";

import { revalidatePath } from "next/cache";
import { ApiError, ForbiddenError, UnauthorizedError, getConsoleApi } from "@/lib/api";
import { DASHBOARD_PATH } from "@/lib/routes";
import { redirectOnAuthError, requireSessionToken } from "@/lib/session";
import type { CancelOutcome } from "./cancel-outcome";

/**
 * Calls the cancel-departure operation: every confirmed and waitlisted booking
 * is cancelled and those riders notified by the backend.
 */
export async function cancelDeparture(departureId: string): Promise<CancelOutcome> {
  const token = await requireSessionToken();
  try {
    const result = await getConsoleApi().cancelDeparture(token, departureId);
    revalidatePath(DASHBOARD_PATH);
    return { status: "cancelled", ...result };
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) redirectOnAuthError(error);
    if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
      return { status: "error", message: `This departure can no longer be cancelled: ${error.message}.` };
    }
    console.error("Cancel departure failed", error);
    return { status: "error", message: "The departure could not be cancelled. Try again." };
  }
}

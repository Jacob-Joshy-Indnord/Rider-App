"use server";

import { redirect } from "next/navigation";
import { SIGN_IN_PATH } from "@/lib/routes";
import { clearSession } from "@/lib/session";

export async function signOut(): Promise<void> {
  await clearSession();
  redirect(`${SIGN_IN_PATH}?reason=signed-out`);
}

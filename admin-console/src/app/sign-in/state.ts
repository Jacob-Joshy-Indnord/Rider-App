/** Failed states echo the email back so the form can keep it after React resets it. */
export type SignInState =
  | { status: "idle" }
  | { status: "error"; reason: "missing-fields" | "invalid-credentials" | "unavailable"; message: string; email: string }
  | { status: "access-denied"; message: string; email: string };

export const ACCESS_DENIED_MESSAGE =
  "The admin console is only available to users with the dispatcher role.";

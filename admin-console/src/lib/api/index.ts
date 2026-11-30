import { createHttpConsoleApi } from "./http";
import { createMockConsoleApi } from "./mock";
import type { ConsoleApi } from "./types";

export * from "./types";
export * from "./errors";

let instance: ConsoleApi | undefined;

/** Server-side accessor for the console API, configured from the environment. */
export function getConsoleApi(): ConsoleApi {
  if (instance) return instance;
  if (process.env.CONSOLE_API_MODE === "mock") {
    instance = createMockConsoleApi();
  } else {
    const baseUrl = process.env.CONSOLE_API_BASE_URL;
    if (!baseUrl) {
      throw new Error("CONSOLE_API_BASE_URL is not set (or set CONSOLE_API_MODE=mock for local fixtures)");
    }
    instance = createHttpConsoleApi({ baseUrl });
  }
  return instance;
}

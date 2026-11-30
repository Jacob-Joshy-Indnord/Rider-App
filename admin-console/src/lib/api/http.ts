import { errorForStatus } from "./errors";
import type {
  CancelDepartureResult,
  ConsoleApi,
  Departure,
  DepartureManifest,
  SignInResult,
} from "./types";

interface HttpConsoleApiOptions {
  baseUrl: string;
  fetch?: typeof fetch;
}

/**
 * Console API client backed by the dispatcher backend's HTTP endpoints.
 * Every call except sign-in carries the dispatcher session token.
 */
export function createHttpConsoleApi({ baseUrl, fetch: fetchImpl = fetch }: HttpConsoleApiOptions): ConsoleApi {
  const root = baseUrl.replace(/\/+$/, "");

  async function request<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
    const { token, headers, ...rest } = init;
    const response = await fetchImpl(`${root}${path}`, {
      ...rest,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(rest.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
    if (!response.ok) {
      let message = response.statusText || `Request failed (${response.status})`;
      try {
        const body = (await response.json()) as { message?: string };
        if (body?.message) message = body.message;
      } catch {
        // Non-JSON error body; keep the status text.
      }
      throw errorForStatus(response.status, message);
    }
    return (await response.json()) as T;
  }

  const departurePath = (id: string) => `/dispatcher/departures/${encodeURIComponent(id)}`;

  return {
    signIn: (email, password) =>
      request<SignInResult>("/dispatcher/sessions", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    listDepartures: (token, options = {}) => {
      const query = options.date ? `?date=${encodeURIComponent(options.date)}` : "";
      return request<Departure[]>(`/dispatcher/departures${query}`, { token });
    },
    getDeparture: (token, id) => request<Departure>(departurePath(id), { token }),
    cancelDeparture: (token, id) =>
      request<CancelDepartureResult>(`${departurePath(id)}/cancel`, { method: "POST", token }),
    getManifest: (token, id) => request<DepartureManifest>(`${departurePath(id)}/manifest`, { token }),
  };
}

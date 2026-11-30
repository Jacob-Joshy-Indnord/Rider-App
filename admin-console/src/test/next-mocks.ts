import { vi } from "vitest";

/**
 * Minimal stand-ins for Next's request-scoped APIs so server actions and
 * server components can be exercised in Vitest.
 */

export class RedirectSignal extends Error {
  constructor(readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

export const cookieJar = new Map<string, { value: string; options?: Record<string, unknown> }>();

export const cookiesMock = {
  get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)!.value } : undefined),
  has: (name: string) => cookieJar.has(name),
  set: (name: string, value: string, options?: Record<string, unknown>) => {
    cookieJar.set(name, { value, options });
  },
  delete: (name: string) => {
    cookieJar.delete(name);
  },
};

export const redirectMock = vi.fn((url: string): never => {
  throw new RedirectSignal(url);
});

export const notFoundMock = vi.fn((): never => {
  throw new Error("NEXT_NOT_FOUND");
});

export function resetNextMocks() {
  cookieJar.clear();
  redirectMock.mockClear();
  notFoundMock.mockClear();
}

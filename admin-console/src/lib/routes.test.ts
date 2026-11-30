import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./routes";

describe("safeReturnPath", () => {
  it.each([
    [undefined, "/dashboard"],
    ["", "/dashboard"],
    ["/", "/dashboard"],
    ["/sign-in", "/dashboard"],
    ["/sign-in?next=/x", "/dashboard"],
    ["https://evil.example", "/dashboard"],
    ["//evil.example", "/dashboard"],
    ["/\\evil.example", "/dashboard"],
    ["/departures/dep-1/manifest", "/departures/dep-1/manifest"],
  ])("%s → %s", (input, expected) => {
    expect(safeReturnPath(input)).toBe(expected);
  });
});

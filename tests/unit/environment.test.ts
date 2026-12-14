import { expect, it } from "vitest";
import { parseEnvironment } from "@config/environment";

it("starts without credentials and drops unrelated environment values", () => {
  expect(parseEnvironment({ OTHER: "ignored" })).toEqual({});
});

it("accepts an explicit local origin", () => {
  const settings = { APP_ORIGIN: "http://localhost:3000" };
  expect(parseEnvironment(settings)).toEqual(settings);
});

it.each(["invalid", "ftp://example.org", "https://example.org/private", "https://user:pass@example.org"])(
  "rejects unsuitable origins without echoing the input (%#)",
  (APP_ORIGIN) => {
    expect(() => parseEnvironment({ APP_ORIGIN })).toThrow(/^Invalid environment settings for APP_ORIGIN$/);
  },
);

import { describe, it, expect, vi, afterEach } from "vitest";
import { isTokenValid } from "@/lib/auth";

// Helper: create a fake JWT with a given exp timestamp
function makeToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe("isTokenValid", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns true for a token that has not expired", () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    const token = makeToken({ exp: futureExp, sub: "user-1" });
    expect(isTokenValid(token)).toBe(true);
  });

  it("returns false for an expired token", () => {
    const pastExp = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
    const token = makeToken({ exp: pastExp, sub: "user-1" });
    expect(isTokenValid(token)).toBe(false);
  });

  it("returns false for a token without exp claim", () => {
    const token = makeToken({ sub: "user-1" });
    expect(isTokenValid(token)).toBe(false);
  });

  it("returns false for a malformed token (not 3 parts)", () => {
    expect(isTokenValid("not-a-jwt")).toBe(false);
    expect(isTokenValid("only.two")).toBe(false);
    expect(isTokenValid("")).toBe(false);
  });

  it("returns false for a token with invalid base64 payload", () => {
    expect(isTokenValid("header.!!!invalid!!!.signature")).toBe(false);
  });

  it("correctly handles a token expiring at the exact current time", () => {
    const now = Math.floor(Date.now() / 1000);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    const token = makeToken({ exp: now });
    expect(isTokenValid(token)).toBe(false); // exp is exclusive
  });
});

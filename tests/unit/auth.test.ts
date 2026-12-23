import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/safe-next";
import { hashVerificationToken } from "@/lib/auth/token-hash";

describe("auth utilities", () => {
  it("allows safe internal redirect paths only", () => {
    expect(safeNext("/dashboard")).toBe("/dashboard");
    expect(safeNext("/akun?tab=saved")).toBe("/akun?tab=saved");
    expect(safeNext("https://evil.test")).toBeNull();
    expect(safeNext("//evil.test")).toBeNull();
    expect(safeNext("/\\evil")).toBeNull();
    expect(safeNext("")).toBeNull();
    expect(safeNext(undefined)).toBeNull();
  });

  it("hashes verification tokens deterministically with SHA-256 hex", () => {
    const h1 = hashVerificationToken("abc123");
    const h2 = hashVerificationToken("abc123");
    const h3 = hashVerificationToken("xyz789");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
  });
});

import { describe, expect, it } from "vitest";
import {
  inquirySubmitSchema,
  isSpamTiming,
  suggestAgencyId,
  trackLookupSchema,
} from "@/lib/validation/inquiry";
import { generateTrackingCode, normalizeTrackingCode } from "@/lib/tracking-code";

describe("inquiry tracking & validation", () => {
  it("generates tracking codes matching INV-XXXX-XXXX-XX without ambiguous chars", () => {
    const code = generateTrackingCode();
    expect(code).toMatch(/^INV-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}$/);
  });

  it("normalizes tracking code spacing and casing", () => {
    expect(normalizeTrackingCode("  inv-7v8n-k4bu-tu ")).toBe("INV-7V8N-K4BU-TU");
  });

  it("rejects inquiry submission without consent", () => {
    const res = inquirySubmitSchema.safeParse({
      name: "Budi Santoso",
      email: "budi@example.com",
      message: "Saya ingin mengetahui detail lokasi proyek ini.",
      consent: false,
      renderedAt: Date.now() - 5000,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid inquiry submission", () => {
    const res = inquirySubmitSchema.safeParse({
      name: "Budi Santoso",
      email: "BUDI@Example.COM",
      phone: "08123456789",
      organization: "PT Maju",
      message: "Saya ingin mengetahui detail lokasi dan perizinan proyek.",
      consent: true,
      renderedAt: Date.now() - 5000,
      website: "",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.email).toBe("budi@example.com");
    }
  });

  it("flags too-fast and stale form submissions as spam timing", () => {
    const now = 1_700_000_000_000;
    expect(isSpamTiming(now - 500, now)).toBe(true);
    expect(isSpamTiming(now - 5000, now)).toBe(false);
    expect(isSpamTiming(now - 25 * 60 * 60 * 1000, now)).toBe(true);
  });

  it("validates track lookup schema and agency suggestion", () => {
    expect(
      trackLookupSchema.safeParse({ trackingCode: "INV-7V8N-K4BU-TU", email: "a@b.co" }).success,
    ).toBe(true);
    expect(suggestAgencyId({ sector: { agencyId: 3 } })).toBe(3);
    expect(suggestAgencyId(null)).toBeNull();
  });
});

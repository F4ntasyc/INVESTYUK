import { describe, expect, it } from "vitest";
import {
  canManageInquiry,
  canManageOpportunity,
  inquiryScope,
  opportunityScope,
} from "@/lib/data/dashboard-scope";
import { buildAnonymizedInquiryEmail, isAllowedStatusTransition } from "@/lib/data/inquiry-rules";
import { parseMarkdown, sanitizeMarkdownUrl } from "@/lib/markdown";
import { maskEmail, maskPhone } from "@/lib/mask";

describe("dashboard scope, masking, rules & markdown safety", () => {
  const admin = { id: "a", name: "Admin", email: "a@x.test", role: "ADMIN" as const, agencyId: null };
  const dinas = { id: "d", name: "Dinas", email: "d@x.test", role: "DINAS" as const, agencyId: 2 };
  const investor = { id: "i", name: "Inv", email: "i@x.test", role: "INVESTOR" as const, agencyId: null };

  it("scopes opportunities and inquiries by role", () => {
    expect(opportunityScope(admin)).toEqual({});
    expect(opportunityScope(dinas)).toEqual({ sector: { agencyId: 2 } });
    expect(opportunityScope(investor)).toEqual({ id: -1 });
    expect(inquiryScope(admin)).toEqual({});
    expect(canManageOpportunity(dinas, 2)).toBe(true);
    expect(canManageOpportunity(dinas, 3)).toBe(false);
  });

  it("authorizes inquiry access for ADMIN and scoped DINAS only", () => {
    expect(
      canManageInquiry(admin, { assignedAgencyId: 99, opportunitySectorAgencyId: 98 }),
    ).toBe(true);
    expect(
      canManageInquiry(dinas, { assignedAgencyId: 2, opportunitySectorAgencyId: 5 }),
    ).toBe(true);
    expect(
      canManageInquiry(dinas, { assignedAgencyId: null, opportunitySectorAgencyId: 2 }),
    ).toBe(true);
    expect(
      canManageInquiry(dinas, { assignedAgencyId: 3, opportunitySectorAgencyId: 4 }),
    ).toBe(false);
    expect(
      canManageInquiry(investor, { assignedAgencyId: 2, opportunitySectorAgencyId: 2 }),
    ).toBe(false);
  });

  it("masks emails and phone numbers safely", () => {
    expect(maskEmail("budi.santoso@gmail.com")).toBe("bu***@gm***.com");
    expect(maskEmail("a@b.co")).toBe("a***@b***.co");
    expect(maskEmail(null)).toBe("—");
    expect(maskPhone("08123456789")).toBe("0812****89");
    expect(maskPhone(null)).toBe("—");
  });

  it("enforces inquiry status transitions", () => {
    expect(isAllowedStatusTransition("NEW", "IN_PROGRESS", "DINAS")).toBe(true);
    expect(isAllowedStatusTransition("IN_PROGRESS", "REPLIED", "DINAS")).toBe(true);
    expect(isAllowedStatusTransition("REPLIED", "DONE", "DINAS")).toBe(true);
    expect(isAllowedStatusTransition("REPLIED", "NEW", "DINAS")).toBe(false);
    expect(isAllowedStatusTransition("DONE", "NEW", "DINAS")).toBe(false);
    expect(isAllowedStatusTransition("DONE", "IN_PROGRESS", "ADMIN")).toBe(true);
    expect(isAllowedStatusTransition("DONE", "REPLIED", "ADMIN")).toBe(true);
    expect(isAllowedStatusTransition("NEW", "NEW", "ADMIN")).toBe(false);
    expect(buildAnonymizedInquiryEmail(42)).toBe("anon-42@anonymized.invalid");
  });

  it("blocks dangerous markdown URLs while keeping safe links", () => {
    expect(sanitizeMarkdownUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeMarkdownUrl("data:text/html,<script>")).toBeNull();
    expect(sanitizeMarkdownUrl("https://example.com/guide")).toBe("https://example.com/guide");
    expect(sanitizeMarkdownUrl("/peluang")).toBe("/peluang");

    const blocks = parseMarkdown("## Judul\n\nKlik [di sini](javascript:alert(1)).");
    expect(blocks[0].type).toBe("heading");
    expect(blocks[1].type).toBe("paragraph");
    if (blocks[1].type === "paragraph") {
      expect(blocks[1].tokens.some((t) => t.type === "link")).toBe(false);
    }
  });
});

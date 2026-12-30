import { describe, expect, it } from "vitest";

import {
  VENDOR_DOCUMENT_EXPIRING_SOON_DAYS,
  vendorDocumentExpiry,
} from "../../src/lib/vendorDocuments.js";

const NOW = new Date("2026-08-17T12:00:00.000Z");
const daysFromNow = (days: number) =>
  new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);

describe("vendorDocumentExpiry", () => {
  it("has no status for a document that never expires", () => {
    expect(vendorDocumentExpiry(null, NOW)).toBeNull();
    expect(vendorDocumentExpiry(undefined, NOW)).toBeNull();
    expect(vendorDocumentExpiry("", NOW)).toBeNull();
  });

  it("has no status for an unreadable date", () => {
    expect(vendorDocumentExpiry("not a date", NOW)).toBeNull();
  });

  it("reads a past expiry as expired", () => {
    expect(vendorDocumentExpiry(daysFromNow(-1), NOW)).toBe("expired");
  });

  it("reads the expiry moment itself as expired", () => {
    expect(vendorDocumentExpiry(NOW, NOW)).toBe("expired");
  });

  it("reads the window before an expiry as expiring soon", () => {
    expect(vendorDocumentExpiry(daysFromNow(1), NOW)).toBe("expiringSoon");
    expect(
      vendorDocumentExpiry(
        daysFromNow(VENDOR_DOCUMENT_EXPIRING_SOON_DAYS),
        NOW,
      ),
    ).toBe("expiringSoon");
  });

  it("reads anything past the window as current", () => {
    expect(
      vendorDocumentExpiry(
        daysFromNow(VENDOR_DOCUMENT_EXPIRING_SOON_DAYS + 1),
        NOW,
      ),
    ).toBe("current");
  });

  it("accepts an ISO string as readily as a Date", () => {
    expect(vendorDocumentExpiry(daysFromNow(5).toISOString(), NOW)).toBe(
      "expiringSoon",
    );
  });
});

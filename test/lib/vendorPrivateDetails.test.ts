import { describe, expect, it } from "vitest";

import {
  VENDOR_INSURANCE_TYPES,
  isVendorInsuranceType,
  missingVerificationDetails,
  vendorDetailsOnFile,
  verifiedVendorNeedsUpdatedInfo,
} from "../../src/lib/vendorPrivateDetails.js";

describe("VENDOR_INSURANCE_TYPES", () => {
  it("is the coverage set the catalog records", () => {
    expect(VENDOR_INSURANCE_TYPES).toEqual([
      "general-liability",
      "workers-comp",
      "auto",
      "umbrella",
      "professional",
      "other",
    ]);
  });

  it("recognizes only its own members", () => {
    expect(isVendorInsuranceType("workers-comp")).toBe(true);
    expect(isVendorInsuranceType("liability")).toBe(false);
    expect(isVendorInsuranceType(undefined)).toBe(false);
  });
});

describe("vendorDetailsOnFile", () => {
  it("lists nothing for a vendor with no Private Details", () => {
    expect(vendorDetailsOnFile(undefined)).toEqual([]);
  });

  it("lists only what is on file, whatever else is missing", () => {
    expect(
      vendorDetailsOnFile({ w9DocumentId: "doc-1", licenses: [{}] }),
    ).toEqual(["License", "W-9"]);
  });

  it("lists an expired record as on file", () => {
    expect(
      vendorDetailsOnFile({ insurance: [{ expiresAt: "2000-01-01" }] }),
    ).toEqual(["Insurance"]);
  });
});

describe("missingVerificationDetails", () => {
  it("reports everything for a vendor with no Private Details", () => {
    expect(missingVerificationDetails(undefined)).toEqual([
      "Legal name",
      "EIN",
      "W-9",
      "Insurance",
      "License",
    ]);
  });

  it("reports nothing once each detail is on file", () => {
    expect(
      missingVerificationDetails({
        legalName: "Ace Plumbing LLC",
        ein: "12-3456789",
        w9DocumentId: "doc-w9",
        insurance: [{ id: "i1", type: "general-liability" }],
        licenses: [{ id: "l1" }],
      }),
    ).toEqual([]);
  });

  it("counts whitespace as absent", () => {
    expect(
      missingVerificationDetails({
        legalName: "   ",
        ein: "12-3456789",
        w9DocumentId: "doc-w9",
        insurance: [{ id: "i1" }],
        licenses: [{ id: "l1" }],
      }),
    ).toEqual(["Legal name"]);
  });

  it("reads an expired policy as present, not missing", () => {
    expect(
      missingVerificationDetails({
        legalName: "Ace Plumbing LLC",
        ein: "12-3456789",
        w9DocumentId: "doc-w9",
        insurance: [
          {
            id: "i1",
            type: "general-liability",
            expiresAt: "2020-01-01T00:00:00.000Z",
          },
        ],
        licenses: [{ id: "l1" }],
      }),
    ).toEqual([]);
  });
});

describe("verifiedVendorNeedsUpdatedInfo", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  const past = "2026-05-01T00:00:00Z";
  const future = "2027-05-01T00:00:00Z";

  const verified = (overrides: Record<string, unknown> = {}) => ({
    kohostVerified: true,
    private: {
      legalName: "Acme Plumbing LLC",
      ein: "12-3456789",
      w9DocumentId: "doc-w9",
      insurance: [
        { id: "ins-1", type: "general-liability", expiresAt: future },
      ],
      licenses: [{ id: "lic-1", expiresAt: future }],
      documents: [],
      ...overrides,
    },
  });

  it("is false for a verified vendor whose evidence is all current", () => {
    expect(verifiedVendorNeedsUpdatedInfo(verified(), now)).toBe(false);
  });

  it("is true for a verified vendor with an expired insurance policy", () => {
    const vendor = verified({
      insurance: [{ id: "ins-1", type: "general-liability", expiresAt: past }],
    });
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(true);
  });

  it("is true for a verified vendor with an expired licence", () => {
    const vendor = verified({ licenses: [{ id: "lic-1", expiresAt: past }] });
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(true);
  });

  it("is true when the certificate behind a current policy has expired", () => {
    const vendor = verified({
      insurance: [
        {
          id: "ins-1",
          type: "general-liability",
          expiresAt: future,
          documentId: "doc-coi",
        },
      ],
      documents: [{ id: "doc-coi", label: "COI", expiresAt: past }],
    });
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(true);
  });

  it("ignores an expired document that stands behind no verification detail", () => {
    const vendor = verified({
      documents: [{ id: "doc-menu", label: "Menu", expiresAt: past }],
    });
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(false);
  });

  it("does not count a record that is only expiring soon", () => {
    const vendor = verified({
      licenses: [{ id: "lic-1", expiresAt: "2026-06-10T00:00:00Z" }],
    });
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(false);
  });

  it("is true for a verified vendor missing a verification detail", () => {
    expect(
      verifiedVendorNeedsUpdatedInfo(verified({ w9DocumentId: null }), now),
    ).toBe(true);
  });

  it("is false for an unverified vendor, whose still-needed list says what is missing", () => {
    const vendor = {
      ...verified({ licenses: [{ id: "lic-1", expiresAt: past }] }),
      kohostVerified: false,
    };
    expect(verifiedVendorNeedsUpdatedInfo(vendor, now)).toBe(false);
  });
});

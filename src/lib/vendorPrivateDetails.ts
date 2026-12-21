import { vendorDocumentExpiry } from "./vendorDocuments.js";

/**
 * The coverages Kohost records against a catalog Vendor. An enum rather than
 * free text because the whole point of the record is answering "is this vendor
 * covered for X" across the catalog, which two spellings of "general liability"
 * would defeat. `other` is the escape hatch, and the carrier/limit fields say
 * what it is.
 */
export const VENDOR_INSURANCE_TYPES = [
  "general-liability",
  "workers-comp",
  "auto",
  "umbrella",
  "professional",
  "other",
] as const;

export type VendorInsuranceType = (typeof VENDOR_INSURANCE_TYPES)[number];

export const VENDOR_INSURANCE_TYPE_LABELS: Record<VendorInsuranceType, string> =
  {
    "general-liability": "General liability",
    "workers-comp": "Workers' compensation",
    auto: "Commercial auto",
    umbrella: "Umbrella",
    professional: "Professional",
    other: "Other",
  };

export function isVendorInsuranceType(
  value: unknown,
): value is VendorInsuranceType {
  return (VENDOR_INSURANCE_TYPES as readonly unknown[]).includes(value);
}

/**
 * What a catalog Vendor's rate is charged per. An enum so "hourly" and "per
 * hour" stay one answer when rates are compared across vendors; `flat` is a
 * price for the job as described.
 */
export const VENDOR_RATE_UNITS = ["hour", "day", "visit", "flat"] as const;

export type VendorRateUnit = (typeof VENDOR_RATE_UNITS)[number];

export const VENDOR_RATE_UNIT_LABELS: Record<VendorRateUnit, string> = {
  hour: "per hour",
  day: "per day",
  visit: "per visit",
  flat: "flat",
};

export function isVendorRateUnit(value: unknown): value is VendorRateUnit {
  return (VENDOR_RATE_UNITS as readonly unknown[]).includes(value);
}

/**
 * What Kohost must have on file before it can mark a vendor Kohost verified,
 * in the order the editor reports them missing. Nothing else asks for them:
 * a vendor can be saved, and listed, with none of them.
 */
export const VENDOR_VERIFICATION_DETAILS = [
  "Legal name",
  "EIN",
  "W-9",
  "Insurance",
  "License",
] as const;

export type VendorVerificationDetail =
  (typeof VENDOR_VERIFICATION_DETAILS)[number];

interface VendorPrivateLike {
  legalName?: string | null;
  ein?: string | null;
  w9DocumentId?: string | null;
  insurance?: readonly unknown[] | null;
  licenses?: readonly unknown[] | null;
}

/**
 * Which of {@link VENDOR_VERIFICATION_DETAILS} a Vendor has nothing on file for,
 * derived every time it is read. Emptiness is the only test — a record's
 * contents, and whether it has expired, are the editor's business, so a vendor
 * with a lapsed policy reads as having insurance details and an expiry
 * warning rather than as missing them.
 */
export function missingVerificationDetails(
  privateDetails: VendorPrivateLike | null | undefined,
): VendorVerificationDetail[] {
  const details = privateDetails ?? {};
  const missing: VendorVerificationDetail[] = [];

  if (!details.legalName?.trim()) missing.push("Legal name");
  if (!details.ein?.trim()) missing.push("EIN");
  if (!details.w9DocumentId) missing.push("W-9");
  if (!details.insurance?.length) missing.push("Insurance");
  if (!details.licenses?.length) missing.push("License");

  return missing;
}

/**
 * What a client may see Kohost holds for a managed vendor, as a checklist of
 * what is on file. Only presence shows: never an expiry, never what is
 * missing, never the record itself.
 */
export const VENDOR_ON_FILE_DETAILS = ["License", "Insurance", "W-9"] as const;

export type VendorOnFileDetail = (typeof VENDOR_ON_FILE_DETAILS)[number];

export function vendorDetailsOnFile(
  privateDetails: VendorPrivateLike | null | undefined,
): VendorOnFileDetail[] {
  const missing = new Set<string>(missingVerificationDetails(privateDetails));
  return VENDOR_ON_FILE_DETAILS.filter((detail) => !missing.has(detail));
}

interface DatedRecord {
  expiresAt?: string | Date | null;
  documentId?: string | null;
}

interface VendorEvidenceLike extends VendorPrivateLike {
  insurance?: readonly DatedRecord[] | null;
  licenses?: readonly DatedRecord[] | null;
  documents?:
    readonly { id: string; expiresAt?: string | Date | null }[] | null;
}

/**
 * Whether a verified Vendor needs updated info: a verification detail is
 * missing, or an insurance policy, a licence or a document standing behind
 * one has expired. The mark itself never drops on expiry, so this is the flag
 * that says the paperwork behind it has lapsed. An unverified Vendor reads
 * false here: in the catalog what it lacks is the still-needed list's to say.
 * A managed vendor also needs updated info once unverified; the API's
 * `managedVendorNeedsUpdatedInfo` adds that case.
 */
export function verifiedVendorNeedsUpdatedInfo(
  vendor: {
    kohostVerified?: boolean | null;
    private?: VendorEvidenceLike | null;
  },
  now: Date = new Date(),
): boolean {
  if (!vendor.kohostVerified) return false;
  const details = vendor.private ?? {};
  if (missingVerificationDetails(details).length > 0) return true;

  const records = [...(details.insurance ?? []), ...(details.licenses ?? [])];
  const evidenceIds = new Set(
    [
      details.w9DocumentId,
      ...records.map((record) => record.documentId),
    ].filter(Boolean),
  );
  const evidenceDocuments = (details.documents ?? []).filter((document) =>
    evidenceIds.has(document.id),
  );
  return [...records, ...evidenceDocuments].some(
    (record) => vendorDocumentExpiry(record.expiresAt, now) === "expired",
  );
}

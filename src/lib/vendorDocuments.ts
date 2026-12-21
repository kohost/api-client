/** How far ahead of an expiry date a document reads as expiring. */
export const VENDOR_DOCUMENT_EXPIRING_SOON_DAYS = 30;

export type VendorDocumentExpiry = "expired" | "expiringSoon" | "current";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Where a document sits against its own expiry date, computed from
 * `expiresAt` every time it is read and never stored. A stored flag would be
 * wrong the day after it was written and would need a job to keep true; a date
 * and a clock are enough.
 *
 * A document with no expiry has no status — a W-9 does not expire, and
 * inventing "current" for it would put a reassuring badge on a document nobody
 * checked.
 */
export function vendorDocumentExpiry(
  expiresAt: string | Date | null | undefined,
  now: Date = new Date(),
): VendorDocumentExpiry | null {
  if (!expiresAt) return null;
  const expiry = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (Number.isNaN(expiry.getTime())) return null;

  const remainingMs = expiry.getTime() - now.getTime();
  if (remainingMs <= 0) return "expired";
  if (remainingMs <= VENDOR_DOCUMENT_EXPIRING_SOON_DAYS * DAY_MS) {
    return "expiringSoon";
  }
  return "current";
}

import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";
import { mediaFileSchema } from "./mediaFile";
import {
  VENDOR_INSURANCE_TYPES,
  VENDOR_RATE_UNITS,
} from "../lib/vendorPrivateDetails";
import { VENDOR_CATEGORY_KEYS } from "../lib/categories";

const vendorDocumentSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "url", "label", "mimeType", "size", "uploadedAt"],
  properties: {
    id: { type: "string" },
    url: { type: "string", format: "uri" },
    label: { type: "string", maxLength: 200 },
    expiresAt: { $ref: "definitions.json#/definitions/date" },
    mimeType: { type: "string" },
    size: { type: "integer", minimum: 0 },
    uploadedAt: { $ref: "definitions.json#/definitions/date" },
    uploadedBy: { type: ["string", "null"] },
  },
} as const;

const vendorInsuranceSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "type"],
  properties: {
    id: { type: "string" },
    type: {
      type: "string",
      enum: VENDOR_INSURANCE_TYPES,
    },
    carrier: { type: ["string", "null"], maxLength: 200 },
    policyNumber: { type: ["string", "null"], maxLength: 100 },
    coverageLimit: {
      type: ["string", "null"],
      maxLength: 100,
      description:
        "The limit as the certificate states it — '$1M per occurrence / $2M aggregate' is a sentence, not a number.",
    },
    expiresAt: {
      anyOf: [{ $ref: "definitions.json#/definitions/date" }, { type: "null" }],
    },
    documentId: { type: ["string", "null"] },
  },
} as const;

const vendorLicenseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id"],
  properties: {
    id: { type: "string" },
    type: { type: ["string", "null"], maxLength: 200 },
    number: { type: ["string", "null"], maxLength: 100 },
    issuingAuthority: { type: ["string", "null"], maxLength: 200 },
    expiresAt: {
      anyOf: [{ $ref: "definitions.json#/definitions/date" }, { type: "null" }],
    },
    documentId: { type: ["string", "null"] },
  },
} as const;

const vendorContactSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "name"],
  properties: {
    id: { type: "string" },
    name: { type: "string", minLength: 1, maxLength: 200 },
    title: { type: ["string", "null"], maxLength: 200 },
    email: { type: ["string", "null"], format: "email" },
    phone: { type: ["string", "null"], pattern: "^\\+[0-9]{1,14}$" },
  },
} as const;

const vendorHoursEntrySchema = {
  type: "object",
  additionalProperties: false,
  required: ["day", "open", "close"],
  properties: {
    day: {
      type: "integer",
      minimum: 0,
      maximum: 6,
      description: "Day of the week, 0 = Sunday.",
    },
    open: { type: "string", pattern: "^([01][0-9]|2[0-3]):[0-5][0-9]$" },
    close: {
      type: "string",
      pattern: "^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$",
      description:
        "24:00 is the end of the day. A close earlier than open is after midnight.",
    },
  },
} as const;

const vendorRateSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "title", "rate", "unit"],
  properties: {
    id: { type: "string" },
    title: { type: "string", minLength: 1, maxLength: 200 },
    description: { type: ["string", "null"], maxLength: 2000 },
    rate: { type: "integer", minimum: 0 },
    unit: { type: "string", enum: VENDOR_RATE_UNITS },
  },
} as const;

const vendorOrganizationExclusionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["organizationId", "propertyIds", "reason"],
  properties: {
    organizationId: { type: "string", minLength: 1 },
    propertyIds: {
      type: "array",
      description:
        "The Properties the business must not be used at. Empty means the whole Organization.",
      items: { type: "string", minLength: 1 },
    },
    reason: { type: ["string", "null"], maxLength: 500 },
  },
} as const;

/**
 * One business in Kohost's global vendor catalog: the canonical, staff-only
 * record of the contractor itself. Organizations never read one: the Vendor
 * directory is Kohost-internal, and a client holds a Vendor profile that is
 * either managed (tied to a Vendor by Kohost) or custom (ADR-0032).
 *
 * `name` is the only field an entry must carry: a catalog entry starts as a
 * name someone typed and is filled in as Kohost learns the business.
 */
export const vendorSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "vendor.json",
  title: "Vendor",
  type: "object",
  required: ["id", "name"],
  additionalProperties: false,
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    type: {
      type: "string",
      default: "vendor",
      enum: ["vendor"],
    },
    name: {
      type: "string",
      minLength: 1,
      maxLength: 200,
    },
    address: {
      $ref: "definitions.json#/definitions/address",
    },
    latitude: {
      type: ["number", "null"],
    },
    longitude: {
      type: ["number", "null"],
    },
    placeId: {
      type: ["string", "null"],
      description: "Google Places id the address was prefilled from.",
    },
    photo: {
      $ref: "mediaFile.json#",
    },
    email: {
      type: ["string", "null"],
      format: "email",
    },
    phone: {
      type: ["string", "null"],
      pattern: "^\\+[0-9]{1,14}$",
    },
    hours: {
      type: ["array", "null"],
      maxItems: 7,
      description:
        "Business hours in the vendor's local time, one entry per open day ordered by day. A day without an entry is closed; null or absent means the hours are unknown.",
      items: vendorHoursEntrySchema,
    },
    contacts: {
      type: "array",
      default: [],
      description:
        "People at the business. Staff-only: the Vendor directory does not carry them.",
      items: vendorContactSchema,
    },
    notes: {
      type: ["string", "null"],
      maxLength: 1000,
      description:
        "The directory blurb: what this business does, in Kohost's words.",
    },
    serviceRadiusMiles: {
      type: ["number", "null"],
      minimum: 0,
    },
    serviceAreaNotes: {
      type: ["string", "null"],
      maxLength: 500,
    },
    vendorCategories: {
      type: "array",
      default: [],
      description: "Keys of the vendor categories this business is.",
      items: { type: "string", enum: VENDOR_CATEGORY_KEYS },
    },
    certifications: {
      type: "array",
      default: [],
      items: { type: "string" },
    },
    emergencyAvailability: {
      type: "boolean",
      default: false,
    },
    unionStatus: {
      type: "string",
      default: "unknown",
      enum: ["union", "non-union", "unknown"],
    },
    kohostVerified: {
      type: "boolean",
      default: false,
      description: "Kohost's endorsement mark, set by hand.",
    },
    private: {
      type: "object",
      description:
        "Private Details: Kohost's own compliance and commercial record for this business. Never leaves Kohost — the Vendor directory omits it.",
      additionalProperties: false,
      properties: {
        legalName: { type: ["string", "null"], maxLength: 200 },
        ein: { type: ["string", "null"], maxLength: 20 },
        w9DocumentId: {
          type: ["string", "null"],
          description:
            "The document in `documents` that is this business's W-9.",
        },
        rates: {
          type: "array",
          default: [],
          items: vendorRateSchema,
        },
        paymentTerms: { type: ["string", "null"], maxLength: 200 },
        notes: { type: ["string", "null"], maxLength: 5000 },
        insurance: {
          type: "array",
          default: [],
          items: vendorInsuranceSchema,
        },
        licenses: {
          type: "array",
          default: [],
          items: vendorLicenseSchema,
        },
        documents: {
          type: "array",
          default: [],
          items: vendorDocumentSchema,
        },
      },
    },
    organizationExclusions: {
      type: "array",
      description:
        "Organizations that asked Kohost not to use this business, one entry each. Staff-only: it never reaches an Organization, and the Vendor directory does not carry it.",
      items: vendorOrganizationExclusionSchema,
    },
    createdAt: {
      $ref: "definitions.json#/definitions/date",
    },
    updatedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    deletedAt: {
      $ref: "definitions.json#/definitions/date",
    },
  },
} as const;

export type VendorSchema = FromSchema<
  typeof vendorSchema,
  {
    references: [typeof defs, typeof mediaFileSchema];
    deserialize: [
      {
        pattern: {
          format: "date-time";
        };
        output: Date | ISODateString;
      },
    ];
  }
>;

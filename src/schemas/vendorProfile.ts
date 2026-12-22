import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";
import { mediaFileSchema } from "./mediaFile";
import { VENDOR_CATEGORY_KEYS } from "../lib/categories";

/**
 * One Organization's relationship with a contractor, named by `discriminator`.
 * Managed: tied to a catalog Vendor by Kohost (`vendorId` set; the business's
 * identity is read from the catalog and never stored here). Custom: the
 * Organization typed the contractor in and holds the identity itself
 * (`vendorId` null). The schema ties `discriminator` to `vendorId`; which
 * identity fields each kind must carry is the use case's rule.
 */
export const vendorProfileSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "vendorProfile.json",
  title: "VendorProfile",
  type: "object",
  required: ["id", "discriminator"],
  additionalProperties: false,
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    type: {
      type: "string",
      default: "vendorProfile",
      enum: ["vendorProfile"],
    },
    discriminator: {
      type: "string",
      enum: ["custom", "managed"],
      description:
        "Managed: Kohost's record of a catalog Vendor it dispatched, set only by DispatchManagedVendor or ConvertToManagedVendor. Custom: the Organization's own contractor.",
    },
    vendorId: {
      type: ["string", "null"],
      description:
        "The catalog Vendor a managed vendor stands for. Null on a custom vendor.",
    },
    name: {
      type: ["string", "null"],
    },
    address: {
      anyOf: [
        { $ref: "definitions.json#/definitions/address" },
        { type: "null" },
      ],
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
      anyOf: [{ $ref: "mediaFile.json#" }, { type: "null" }],
    },
    email: {
      type: ["string", "null"],
      format: "email",
    },
    phone: {
      type: ["string", "null"],
      pattern: "^\\+[0-9]{1,14}$",
    },
    notes: {
      type: ["string", "null"],
      maxLength: 1000,
    },
    vendorCategories: {
      type: ["array", "null"],
      description:
        "Vendor category keys of a custom profile. A managed vendor stores null and reads them from the catalog.",
      items: { type: "string", enum: VENDOR_CATEGORY_KEYS },
    },
    properties: {
      type: "array",
      description:
        "List of propertyIds where this vendor is enabled. Profiles are org-scoped; an empty list means every property.",
      default: [],
      items: {
        type: "string",
      },
    },
    vendor: {
      type: ["object", "null"],
      readOnly: true,
      description:
        "The catalog Vendor a managed profile is tied to and its verification mark, filled in on every read and never stored. Null on a custom profile.",
      additionalProperties: false,
      required: ["id", "kohostVerified", "onFile"],
      properties: {
        id: { type: "string" },
        kohostVerified: { type: "boolean" },
        onFile: {
          type: "array",
          description:
            "What Kohost holds on file for the Vendor, by name only: never an expiry, never what is missing.",
          items: { type: "string", enum: ["License", "Insurance", "W-9"] },
        },
        needsUpdatedInfo: {
          type: "boolean",
          description:
            "Kohost staff only: the Vendor's verification evidence is expired or missing, or its mark was removed. Never sent to a client.",
        },
        organizationExclusion: {
          type: "object",
          description:
            "Kohost staff only: present when this Organization asked Kohost not to use the Vendor. Never sent to a client.",
          additionalProperties: false,
          required: ["propertyIds"],
          properties: {
            propertyIds: {
              type: "array",
              description:
                "The Properties it must not be used at. Empty means the whole Organization.",
              items: { type: "string" },
            },
          },
        },
      },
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
  allOf: [
    {
      if: {
        properties: { discriminator: { const: "managed" } },
        required: ["discriminator"],
      },
      then: {
        properties: { vendorId: { type: "string", minLength: 1 } },
        required: ["vendorId"],
      },
    },
    {
      if: {
        properties: { discriminator: { const: "custom" } },
        required: ["discriminator"],
      },
      then: { properties: { vendorId: { type: "null" } } },
    },
  ],
} as const;

export type VendorProfileSchema = FromSchema<
  typeof vendorProfileSchema,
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

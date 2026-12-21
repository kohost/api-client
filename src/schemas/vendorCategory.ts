import type { FromSchema } from "json-schema-to-ts";
import { VENDOR_CATEGORY_KEYS } from "../lib/categories";

export const vendorCategorySchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "vendorCategory.json",
  title: "Vendor Category",
  description:
    "A kind of business, e.g. Locksmith or Low Voltage & Cabling (ADR-0031). Code-defined in `VENDOR_CATEGORIES`, never stored: Vendors and Vendor profiles reference them by key.",
  type: "object",
  required: ["key", "name"],
  additionalProperties: false,
  properties: {
    key: {
      type: "string",
      enum: VENDOR_CATEGORY_KEYS,
    },
    name: {
      type: "string",
      minLength: 1,
    },
  },
} as const;

export type VendorCategorySchema = FromSchema<typeof vendorCategorySchema>;

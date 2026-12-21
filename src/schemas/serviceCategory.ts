import type { FromSchema } from "json-schema-to-ts";
import {
  DIVISION_KEYS,
  SERVICE_CATEGORY_KEYS,
  VENDOR_CATEGORY_KEYS,
} from "../lib/categories";

export const serviceCategorySchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "serviceCategory.json",
  title: "Service Category",
  description:
    "A kind of work, e.g. HVAC or Doors & Access (ADR-0031). Code-defined in `SERVICE_CATEGORIES`, never stored: Issues reference one by key.",
  type: "object",
  required: [
    "key",
    "name",
    "description",
    "division",
    "managedBy",
    "vendorCategories",
  ],
  additionalProperties: false,
  properties: {
    key: {
      type: "string",
      enum: SERVICE_CATEGORY_KEYS,
    },
    name: {
      type: "string",
      minLength: 1,
    },
    description: {
      type: "string",
      minLength: 1,
    },
    division: {
      type: "string",
      enum: DIVISION_KEYS,
    },
    managedBy: {
      type: ["string", "null"],
      enum: ["facilities-concierge", null],
      description:
        "The Kohost service that may take this work on, or null when none does.",
    },
    vendorCategories: {
      type: "array",
      description: "The kinds of business that do this work.",
      items: { type: "string", enum: VENDOR_CATEGORY_KEYS },
    },
  },
} as const;

export type ServiceCategorySchema = FromSchema<typeof serviceCategorySchema>;

import type { FromSchema } from "json-schema-to-ts";
import { DIVISION_KEYS } from "../lib/categories";

export const divisionSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "division.json",
  title: "Division",
  description:
    "A group of service categories that seeds a Department of the same name (ADR-0031). Code-defined in `DIVISIONS`, never stored.",
  type: "object",
  required: ["key", "name"],
  additionalProperties: false,
  properties: {
    key: {
      type: "string",
      enum: DIVISION_KEYS,
    },
    name: {
      type: "string",
      minLength: 1,
    },
  },
} as const;

export type DivisionSchema = FromSchema<typeof divisionSchema>;

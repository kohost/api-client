import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";
import type { identificationSchema } from "./identification";
import type { mediaFileSchema } from "./mediaFile";
import type { paymentSchema } from "./payment";

export const systemUserSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "systemUser.json",
  title: "System User",
  description:
    "A system user is a user that originated from an external 3rd party system.",
  type: "object",
  required: ["id", "firstName", "lastName"],
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    type: {
      type: "string",
      default: "systemUser",
      enum: ["systemUser"],
    },
    driver: {
      $ref: "definitions.json#/definitions/driver",
    },
    firstName: {
      type: "string",
    },
    lastName: {
      type: "string",
    },
    phone: {
      type: ["string", "null"],
      pattern: "^\\+[0-9]{1,14}$",
    },
    email: {
      type: ["string", "null"],
      format: "email",
    },
    address: {
      $ref: "definitions.json#/definitions/address",
    },
    photo: {
      type: "string",
    },
    jobTitle: {
      type: "string",
    },
    dob: {
      type: "string",
    },
    gender: {
      type: ["string", "null"],
      enum: ["male", "female", null],
    },
    roles: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "Administrator",
          "Caretaker",
          "Colleague",
          "Friend",
          "Guardian",
          "Guest",
          "Maintenance",
          "Manager",
          "Neighbor",
          "Parent",
          "Relative",
          "Staff",
          "Student",
          "SuperAdmin",
          "User",
        ],
      },
    },
    nationality: {
      type: "string",
      minLength: 2,
      maxLength: 2,
    },
    notes: {
      type: "array",
      items: {
        type: "string",
      },
    },
    files: {
      type: "array",
      items: {
        $ref: "mediaFile.json#",
      },
    },
    identifications: {
      type: "array",
      items: {
        $ref: "identification.json#",
      },
    },
    payments: {
      type: "array",
      items: {
        $ref: "payment.json#",
      },
    },
    revenue: {
      $ref: "definitions.json#/definitions/revenue",
    },
    createdAt: {
      $ref: "definitions.json#/definitions/date",
    },
    updatedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    systemId: {
      $ref: "definitions.json#/definitions/systemId",
    },
    propertyId: {
      type: "string",
      description:
        "ID of the Property this synced user belongs to. Used as a per-document filter inside the org-scoped database.",
    },
    consent: {
      $ref: "definitions.json#/definitions/consent",
    },
  },
} as const;

export type SystemUserSchema = FromSchema<
  typeof systemUserSchema,
  {
    references: [
      typeof defs,
      typeof mediaFileSchema,
      typeof identificationSchema,
      typeof paymentSchema,
    ];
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

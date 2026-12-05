import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";

export const courtesySchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "courtesy.json",
  title: "Courtesy",
  description: "Any smart courtesy system",
  type: "object",
  required: ["id", "type", "driver", "supportedStates", "state"],
  additionalProperties: false,
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    propertyId: {
      type: ["string", "null"],
      description: "ID of the property this device belongs to, or null for an Organization-level Unassigned Device.",
    },
    spaceId: {
      type: ["string", "null"],
      description: "ID of the space this device is assigned to, or null for an Unassigned Device.",
    },
    createdAt: {
      $ref: "definitions.json#/definitions/date",
    },
    updatedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    name: {
      type: "string",
    },
    type: {
      type: "string",
      enum: ["courtesy"],
      default: "courtesy",
    },
    supportedNotifications: {
      $ref: "definitions.json#/definitions/supportedNotifications",
    },
    notification: {
      $ref: "definitions.json#/definitions/notification",
    },
    driver: {
      $ref: "definitions.json#/definitions/driver",
    },
    offline: {
      type: "boolean",
    },
    supportedStates: {
      type: "array",
      uniqueItems: true,
      items: {
        enum: ["privacy", "service", "none"],
      },
    },
    state: {
      type: "string",
      $ref: "#/properties/supportedStates/items",
    },
    systemId: {
      $ref: "definitions.json#/definitions/systemId",
    },
    watts: {
      $ref: "definitions.json#/definitions/watts",
    },
    icon: {
      type: "string",
    },
    manufacturer: {
      type: "string",
    },
    modelNumber: {
      type: "string",
    },
    serialNumber: {
      type: "string",
    },
    firmwareVersion: {
      type: "string",
    },
  },
} as const;

export type CourtesySchema = FromSchema<
  typeof courtesySchema,
  {
    references: [typeof defs];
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

import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";

export const motionSensorSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "motionSensor.json",
  title: "Motion Sensor",
  description: "Any smart motion sensor",
  type: "object",
  required: ["id", "type", "driver"],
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
      default: "motionSensor",
      enum: ["motionSensor"],
    },
    offline: {
      type: "boolean",
    },
    driver: {
      $ref: "definitions.json#/definitions/driver",
    },
    alerts: {
      $ref: "definitions.json#/definitions/alerts"
    },
    systemId: {
      $ref: "definitions.json#/definitions/systemId",
    },
    supportedNotifications: {
      $ref: "definitions.json#/definitions/supportedNotifications",
    },
    notification: {
      $ref: "definitions.json#/definitions/notification",
    },
    occupied: {
      type: "boolean",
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

export type MotionSensorSchema = FromSchema<
  typeof motionSensorSchema,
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

import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";

export const serverSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "server.json",
  title: "Server",
  description:
    "A server is a physical or virtual machine that runs the Kohost software",
  type: "object",
  additionalProperties: false,
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    name: {
      type: "string",
    },
    type: {
      type: "string",
      enum: ["server"],
      default: "server",
    },
    networkInterfaces: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          mac: { type: "string" },
          ipv4: { type: "array", items: { type: "string" } },
          ipv6: { type: "array", items: { type: "string" } },
          state: { type: "string" },
        },
      },
    },
    containers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          image: { type: "string" },
          status: { type: "string" },
          state: { type: "string" },
          restartCount: { type: "integer" },
          startedAt: { $ref: "definitions.json#/definitions/date" },
        },
      },
    },
    software: {
      type: "object",
      properties: {
        dockerVersion: { type: "string" },
        kernelVersion: { type: "string" },
      },
    },
    hostname: {
      type: "string",
    },
    organizationId: {
      type: "string",
    },
    propertyId: {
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
    operatingSystem: {
      type: "string",
    },
    health: {
      type: "object",
      properties: {
        offline: {
          type: "boolean",
        },
        cpuUsage: {
          type: "number",
        },
        memoryUsage: {
          type: "number",
        },
        diskUsage: {
          type: "number",
        },
        lastHeartbeatAt: {
          $ref: "definitions.json#/definitions/date",
        },
      },
    },
    watts: {
      $ref: "definitions.json#/definitions/watts",
    },
    virtualization: {
      type: "string",
    },
    bootedAt: {
      $ref: "definitions.json#/definitions/date",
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
    architecture: {
      type: "string",
    },
    resources: {
      type: "object",
      properties: {
        cpuCores: { type: "integer" },
        memoryTotal: { type: "integer" },
        diskTotal: { type: "integer" },
      },
    },
    timezone: {
      type: "string",
    },
  },
  required: ["id", "type"],
} as const;

export type ServerSchema = FromSchema<
  typeof serverSchema,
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

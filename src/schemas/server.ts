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
    installedPropertyId: {
      type: "string",
      description:
        "The Property where the Server physically sits, separate from the Property or Properties it serves. Cloud-only: never sent to the box. Create and Update Server require it; Servers that predate it may lack it until a SuperAdmin sets it.",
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
    offlineSince: {
      $ref: "definitions.json#/definitions/date",
    },
    resumedReportingAt: {
      $ref: "definitions.json#/definitions/date",
    },
    intermittent: {
      type: "object",
      description:
        "Platform-maintained. Present while the Server is an Intermittent Server: it went offline again soon after resuming. Cleared when it reports steadily or stays offline.",
      properties: {
        since: {
          $ref: "definitions.json#/definitions/date",
        },
        outageCount: {
          type: "integer",
          description:
            "How many times it has gone offline since `since`, the outage before it became Intermittent included.",
        },
      },
    },
    ticketSolvePending: {
      type: "boolean",
      description:
        "Platform-maintained. True from the Server going offline until it has reported steadily for the solve delay, when the sweep solves its Offline Server Ticket.",
    },
    outageHeld: {
      type: "boolean",
      description:
        "Platform-maintained. True while the Server's current outage, or Intermittent stretch, began in a Maintenance Window and has not been announced. Once the window is over and the Server is still offline, the sweep announces it as a new outage.",
    },
    maintenanceStart: {
      anyOf: [
        { type: ["string", "object"], format: "date-time" },
        { type: "null" },
      ],
      description:
        "Start of the Server's Maintenance Window. While the window is in effect, going offline raises no Ticket and support gets no emails. Null when there is none.",
    },
    maintenanceEnd: {
      anyOf: [
        { type: ["string", "object"], format: "date-time" },
        { type: "null" },
      ],
      description:
        "End of the Server's Maintenance Window; null or absent means it lasts until cleared. A Server still offline once it ends is ticketed as usual.",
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

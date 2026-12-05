import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";

export const cameraSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "camera.json",
  title: "Camera",
  description: "Any smart camera",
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
    discriminator: {
      type: "string",
      enum: ["doorStation"],
    },
    type: {
      type: "string",
      enum: ["camera"],
      default: "camera",
    },
    offline: {
      type: "boolean",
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
    liveStream: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
        },
        driver: {
          type: "string",
          enum: [
            "aws-kinesis",
            "cloudflare-stream",
            "doorbird",
            "digital-watchdog",
            "verkada",
            "mediamtx",
            "mobile-mule",
            "go2rtc",
          ],
        },
        allowedOrigins: {
          type: "array",
          items: {
            type: "string",
          },
        },
        authRequired: {
          type: "boolean",
        },
        authHeaders: {
          type: ["object", "null"],
          additionalProperties: true,
          default: null,
        },
        iframe: {
          type: ["string", "null"],
        },
        hls: {
          type: ["string", "null"],
        },
        webRTC: {
          type: ["string", "null"],
        },
        rtsp: {
          type: ["string", "null"],
          description: "Local RTSP stream URL",
          examples: [
            "rtsp://192.168.1.4:544/channels/1",
            "rtsp://10.145.6.129:8554/unicast",
          ],
        },
        previewImage: {
          type: ["string", "null"],
          description: "Source to preview the camera stream",
          examples: [
            "https://example.com/preview.jpg",
            "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4QBYRXhpZgAATU0AKgAAAAgAA1EQAAEAAAABAQAAAFERAAQAAAABAAABAgABAA",
          ],
        },
        supportsTwoWayAudio: {
          type: "boolean",
        } 
      },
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
    alerts: {
      $ref: "definitions.json#/definitions/alerts"
    },
  },
} as const;

export type CameraSchema = FromSchema<
  typeof cameraSchema,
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

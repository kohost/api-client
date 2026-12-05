import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";

export const mediaSourceSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "mediaSource.json",
  title: "Media Source",
  description: "Any media source",
  type: "object",
  required: ["id", "type", "discriminator", "audio", "video", "driver"],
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
    type: {
      type: "string",
      default: "mediaSource",
      enum: ["mediaSource"],
    },
    discriminator: {
      type: "string",
      enum: [
        "tv",
        "dvr",
        "appleTv",
        "discPlayer",
        "mediaPlayer",
        "paSystem",
        "uncontrolledDevice",
      ],
    },
    alerts: {
      $ref: "definitions.json#/definitions/alerts"
    },
    playlists: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: {
            $ref: "definitions.json#/definitions/id",
          },
          name: {
            $ref: "definitions.json#/definitions/name",
          },
        },
      },
    },
    remote: {
      type: "string",
      enum: [
        "MR22GA",
        "XRT260",
        "XRT270",
        "HOF-16K 1.2",
        "219863500",
        "SONIFI",
        "AKB76039803",
        "BN59-01388A",
        "TRY01",
        "1035792",
      ],
    },
    name: {
      $ref: "definitions.json#/definitions/name",
    },
    driver: {
      $ref: "definitions.json#/definitions/driver",
    },
    offline: {
      type: "boolean",
    },
    audio: {
      type: "boolean",
    },
    video: {
      type: "boolean",
    },
    powerFeedback: {
      type: "boolean",
    },
    volumeFeedback: {
      type: "boolean",
    },
    muted: {
      type: "boolean",
    },
    volume: {
      type: "number",
      minimum: 0,
      maximum: 100,
    },
    brightness: {
      type: "number",
      minimum: 0,
      maximum: 100,
    },
    contrast: {
      type: "number",
      minimum: 0,
      maximum: 100,
    },
    power: {
      type: "string",
      enum: ["on", "off"],
    },
    input: {
      type: "string",
    },
    supportedInputs: {
      type: "array",
      items: {
        type: "string",
      },
    },
    output: {
      type: "array",
      items: {
        type: "string",
      },
    },
    supportedOutputs: {
      type: "array",
      items: {
        type: "string",
      },
    },
    content: {
      type: ["object", "null"],
      additionalProperties: false,
      properties: {
        playlistId: {
          type: "string",
        },
        title: {
          type: "string",
        },
        message: {
          type: "string",
        },
        url: {
          type: "string",
        },
      },
    },
    command: {
      type: ["string", "null"],
      enum: [
        "content",
        "output",
        "mute",
        "muted",
        "volumeUp",
        "volume",
        "volumeDown",
        "enterBrightness",
        "brightness",
        "brightnessUp",
        "brightnessDown",
        "channelUp",
        "channelDown",
        "number0",
        "number1",
        "number2",
        "number3",
        "number4",
        "number5",
        "number6",
        "number7",
        "number8",
        "number9",
        "lastChannel",
        "display",
        "favoriteChannel",
        "play",
        "playing",
        "stop",
        "stopped",
        "pause",
        "paused",
        "fastForward",
        "fastForwarding",
        "rewind",
        "rewinding",
        "instantReplay",
        "record",
        "ac3",
        "pvrMenu",
        "guide",
        "menu",
        "menuUp",
        "menuDown",
        "menuLeft",
        "menuRight",
        "pageUp",
        "pageDown",
        "select",
        "exit",
        "input",
        "power",
        "enterChannel",
        "enterVolume",
        "enterContrast",
        "number10",
        "number11",
        "number12",
        "number13",
        "number14",
        "number15",
        "number16",
        "number10Plus",
        "number20Plus",
        "number100",
        "dash",
        "threeChan",
        "threeD",
        "sixChan",
        "a",
        "add",
        "alarm",
        "am",
        "analog",
        "angle",
        "antenna",
        "antennaEast",
        "antennaWest",
        "aspect",
        "audio1",
        "audio2",
        "audio3",
        "audioDumming",
        "audioLevelDown",
        "audioLevelUp",
        "b",
        "back",
        "c",
        "component1",
        "component2",
        "component3",
        "d",
        "home",
        "list",
        "liveTv",
        "discreteInputCable",
        "powerOff",
        "powerOn",
        "setupMenu",
        "skipForward",
        "skipReverse",
        "video1",
        "video2",
        "video3",
        "video4",
        "video5",
        "details",
        "hdmi1",
        "hdmi2",
        "hdmi3",
        "cecDeviceList",
        "mtsSap",
        "red",
        "green",
        "yellow",
        "blue",
        "alert",
        "order",
      ],
    },
    supportedCommands: {
      type: "array",
      items: {
        $ref: "#/properties/command",
      },
    },
    supportedNotifications: {
      $ref: "definitions.json#/definitions/supportedNotifications",
    },
    notification: {
      $ref: "definitions.json#/definitions/notification",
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
  additionalProperties: false,
} as const;

export type MediaSourceSchema = FromSchema<
  typeof mediaSourceSchema,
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

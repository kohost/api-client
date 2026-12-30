import defs, { ISODateString } from "./definitions";
import type { FromSchema } from "json-schema-to-ts";
import {
  costBillingReview,
  costEntryProperties,
  costEntryRequired,
  nullableMoney,
} from "./costEntry";
import type { mediaFileSchema } from "./mediaFile";

// Fixed-depth rather than recursive: json-schema-to-ts cannot derive types
// from self-referencing schemas, so nested lists are excluded.
const richTextTextNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "text"],
  properties: {
    type: { type: "string", enum: ["text"] },
    text: { type: "string" },
    marks: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", enum: ["bold", "italic", "underline"] },
    },
  },
} as const;

const richTextMentionNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "id", "discriminator", "label"],
  properties: {
    type: { type: "string", enum: ["mention"] },
    id: { type: "string" },
    discriminator: { type: "string", enum: ["user", "vendor", "system"] },
    label: {
      type: "string",
      description:
        "Display name of the mentioned entity, without the leading @.",
    },
  },
} as const;

const richTextTicketNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "id", "number"],
  properties: {
    type: { type: "string", enum: ["ticket"] },
    id: { type: "string" },
    number: {
      type: "string",
      description: "Number of the referenced Ticket, shown as #number.",
    },
  },
} as const;

const richTextHardBreakNode = {
  type: "object",
  additionalProperties: false,
  required: ["type"],
  properties: {
    type: { type: "string", enum: ["hardBreak"] },
  },
} as const;

const richTextInlineNodes = {
  type: "array",
  minItems: 1,
  items: {
    anyOf: [
      richTextTextNode,
      richTextMentionNode,
      richTextTicketNode,
      richTextHardBreakNode,
    ],
  },
} as const;

const richTextParagraphNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "content"],
  properties: {
    type: { type: "string", enum: ["paragraph"] },
    content: richTextInlineNodes,
  },
} as const;

const richTextListItemNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "content"],
  properties: {
    type: { type: "string", enum: ["listItem"] },
    content: richTextInlineNodes,
  },
} as const;

const richTextBulletListNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "content"],
  properties: {
    type: { type: "string", enum: ["bulletList"] },
    content: { type: "array", minItems: 1, items: richTextListItemNode },
  },
} as const;

const richTextOrderedListNode = {
  type: "object",
  additionalProperties: false,
  required: ["type", "content"],
  properties: {
    type: { type: "string", enum: ["orderedList"] },
    content: { type: "array", minItems: 1, items: richTextListItemNode },
  },
} as const;

const fullCostEntrySchema = {
  type: "object",
  additionalProperties: false,
  required: costEntryRequired,
  properties: {
    ...costEntryProperties,
    price: nullableMoney(
      "The authoritative customer price, what the org is charged, what the " +
        "approval gate totals, and what a bill line bills. Seeded at pricing " +
        "from the estimate and the markup, and from then on independent of " +
        "all three: editing `estimate`, `actual`, or `markup` never moves it. " +
        "Only an explicit price write does. Null while the entry is a Pending " +
        "cost, which prices nothing, and while it is a Draft cost, which has " +
        "no customer price until it is recorded.",
    ),
    estimate: nullableMoney(
      "The vendor cost estimate phase of the entry. Null while the entry is " +
        "a Pending cost: this field is what says an amount is known, so a " +
        "null here is the whole definition of pending. Clearing a recorded " +
        "amount back to null is refused; void the entry and record it again.",
    ),
    createdAt: {
      $ref: "definitions.json#/definitions/date",
      description:
        "When the entry was recorded, whether or not it carried an amount. " +
        "A Pending cost has no estimate to be dated by, so this is how long " +
        "the Facilities Manager has been waiting on pricing.",
    },
    createdBy: {
      type: ["string", "null"],
      default: null,
      description:
        "The ID of the user who recorded the entry. Null when the write was " +
        "not user-attributable. Stands in for `price.recordedBy` as the " +
        "entry's author while it is a Pending cost.",
    },
    draftedAt: {
      $ref: "definitions.json#/definitions/date",
      description:
        "When the entry was drafted. Set once on a Draft cost and kept for " +
        "good: recording moves `createdAt` to the moment it was recorded, " +
        "and this keeps when the draft began. Absent on an entry that was " +
        "recorded outright.",
    },
    draftedBy: {
      type: ["string", "null"],
      description:
        "The ID of the user who drafted the entry, kept for good like " +
        "`draftedAt`. Null when the write was not user-attributable; absent " +
        "on an entry that was recorded outright.",
    },
    expectedOn: {
      type: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      default: null,
      description:
        "The Pricing-expected date: the calendar day the vendor promised " +
        "pricing, as YYYY-MM-DD read in the property's timezone. Required " +
        "while the entry is a Pending cost and cleared once it is priced; " +
        "null on entries recorded before the date existed. Overwritten in " +
        "place when the vendor slips. Survives redaction.",
    },
    billingReview: costBillingReview([
      "writtenOff",
      "voided",
      "reinstated",
      "divergenceAcknowledged",
    ]),
    workItemId: {
      type: ["string", "null"],
      default: null,
      description:
        "The Work item on this ticket that produced the cost. Many entries " +
        "may name one visit, so a single trip's labor and materials can be " +
        "itemized. Cleared when the Work item is removed — the money record " +
        "outlives the scheduling record. Internal, redacted org-side.",
    },
    voided: {
      type: "boolean",
      default: false,
      description:
        "Server-maintained denormalization of billingReview (writtenOff " +
        "pattern): true after a voided entry until a reinstated entry " +
        "follows. A voided cost is withdrawn: it counts toward " +
        "neither the approval gate nor financial completion and leaves the " +
        "uninvoiced pool, but stays on the ticket so every viewer sees it " +
        "was voided. Never set by clients.",
    },
  },
} as const;

const redactedCostEntrySchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "description", "currency", "price"],
  properties: {
    id: {
      type: "string",
      description: "The ID of the cost entry.",
    },
    description: {
      type: "string",
      description: "What the cost covers.",
    },
    currency: {
      type: "string",
      default: "USD",
      description: "ISO 4217 currency code of the entry's amounts.",
    },
    price: {
      type: ["object", "null"],
      additionalProperties: false,
      required: ["amount"],
      description:
        "The entry's stored customer price, the only amount an org-side " +
        "viewer receives. Null while the entry is a Pending cost: the org " +
        "sees pricing is owed, and nothing else until it lands.",
      properties: costEntryProperties.price.properties,
    },
    vendorId: costEntryProperties.vendorId,
    vendorName: costEntryProperties.vendorName,
    createdAt: {
      $ref: "definitions.json#/definitions/date",
      description:
        "When the entry was recorded. Carried through redaction so a Pending " +
        "cost, which has no priced phase to be dated by, still has a time.",
    },
    createdBy: {
      type: ["string", "null"],
      default: null,
      description:
        "The ID of the user who recorded the entry, carried through " +
        "redaction so the org side's cost controls know a Pending cost is " +
        "the Facilities Manager's, not theirs.",
    },
    expectedOn: {
      type: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      default: null,
      description:
        "The Pricing-expected date on a Pending cost, YYYY-MM-DD at the " +
        "property. Carried through redaction: the day is the one fact an " +
        "org-side viewer gets about pricing that is owed.",
    },
    voided: {
      type: "boolean",
      default: false,
      description:
        "Whether the entry was voided (withdrawn). Carried through " +
        "redaction so an org-side viewer sees the cost no longer counts.",
    },
    settled: {
      type: "boolean",
      default: false,
      description:
        "Whether a bill has claimed the entry or it was written off, so it " +
        "can no longer be voided. Carried through redaction as a bare flag: " +
        "neither the bill nor the write-off itself is exposed org-side.",
    },
  },
} as const;

const workItemSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "performer"],
  properties: {
    id: {
      type: "string",
      description: "The ID of the work item.",
    },
    performer: {
      type: "object",
      additionalProperties: false,
      required: ["id", "discriminator", "name"],
      description:
        "Who is performing the work — a Vendor, or a staff User the work is " +
        "scheduled to. A discriminated reference in the same shape as " +
        "`assignedTo`, but orthogonal to it: `assignedTo` is who owns the " +
        "ticket, this is who shows up for one visit.",
      properties: {
        id: {
          type: "string",
          description: "The ID of the performer.",
        },
        discriminator: {
          type: "string",
          enum: ["vendor", "user"],
          description: "The discriminator of the performer.",
        },
        name: {
          type: "string",
          description:
            "The performer's name, denormalized at schedule time for rendering.",
        },
      },
    },
    date: {
      type: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      default: null,
      description:
        "The calendar date of the visit as YYYY-MM-DD, read in the property's " +
        "timezone. Null while the item is Pending work, which carries " +
        "`blockedUntil` instead; exactly one of the two is set.",
    },
    blockedUntil: {
      type: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      default: null,
      description:
        "The Blocked-until date of Pending work: the day the Facilities " +
        "Manager expects the blocker to clear and scheduling to become possible, as " +
        "YYYY-MM-DD in the property's timezone. Not a promise the work " +
        "happens that day. Set only while `date` is null; cleared the moment " +
        "the item is scheduled. Overwritten in place when it slips.",
    },
    time: {
      type: ["string", "null"],
      pattern: "^([01]\\d|2[0-3]):[0-5]\\d$",
      default: null,
      description:
        "The 24-hour local start time as HH:mm, or null for a day-only " +
        "commitment. Day-only is first-class, not a missing value.",
    },
    description: {
      type: ["string", "null"],
      default: null,
      description:
        "What the visit is for, in the scheduler's words — the scope handed " +
        "to whoever shows up. Optional: a booking with nothing to add carries " +
        "null, and the performer and the slot are the whole record.",
    },
    scheduledBy: {
      type: ["string", "null"],
      default: null,
      description:
        "The ID of the user whose write created this work item. Null when the write was not user-attributable.",
    },
    scheduledAt: {
      $ref: "definitions.json#/definitions/date",
      description: "When the work item was created.",
    },
    noCharge: {
      type: ["object", "null"],
      additionalProperties: false,
      required: ["setBy", "setAt"],
      default: null,
      description:
        "The explicit decision that this visit will never be billed, or " +
        "null while no decision has been made. A disposition rather than a " +
        "zero-dollar cost: nothing was charged, so there is no amount to " +
        "record, and financial completion asks whether every visit is " +
        "either billed or deliberately not. Reversible while the ticket is " +
        "active; frozen once it closes.",
      properties: {
        setBy: {
          type: ["string", "null"],
          default: null,
          description:
            "The ID of the user whose write set the disposition. Null when " +
            "the write was not user-attributable.",
        },
        setAt: {
          $ref: "definitions.json#/definitions/date",
          description: "When the disposition was set.",
        },
      },
    },
    verification: {
      type: ["object", "null"],
      additionalProperties: false,
      required: ["outcome", "verifiedBy", "verifiedAt"],
      default: null,
      description:
        "What a Facilities Manager saw at this visit, or null while " +
        "nobody has recorded it. The date passing is not an outcome: an " +
        "unverified past-dated visit is unverified, and this slot is the " +
        "only thing that says whether the visit happened. Reversible by the " +
        "Facilities Managers while the ticket is active; frozen once it closes.",
      properties: {
        outcome: {
          type: "string",
          enum: ["completed", "notCompleted"],
          description:
            "Whether the work the visit was booked for got done. A " +
            "not-completed visit is frozen: the return trip is a new work " +
            "item, not a re-dated one.",
        },
        comment: {
          type: ["string", "null"],
          default: null,
          description:
            "What the verifier wants on the record, required when the visit " +
            "was not completed and optional when it was.",
        },
        verifiedBy: {
          type: "object",
          additionalProperties: false,
          required: ["id", "name"],
          description:
            "The Facilities Manager who recorded the outcome, named here so a " +
            "later rename cannot rewrite what the thread already said.",
          properties: {
            id: {
              type: "string",
              description: "The ID of the verifying user.",
            },
            name: {
              type: "string",
              description:
                "The verifying user's name at the time of the write.",
            },
          },
        },
        verifiedAt: {
          $ref: "definitions.json#/definitions/date",
          description: "When the outcome was recorded.",
        },
      },
    },
  },
} as const;

export const ticketSchema = {
  $schema: "http://json-schema.org/draft-07/schema",
  $id: "ticket.json",
  title: "Ticket",
  description: "A ticket is a request from a user.",
  type: "object",
  required: [
    "id",
    "conversation",
    "requester",
    "openedBy",
    "assignedTo",
    "status",
    "priority",
    "tags",
    "createdAt",
    "updatedAt",
  ],
  additionalProperties: false,
  properties: {
    id: {
      $ref: "definitions.json#/definitions/id",
    },
    propertyId: {
      type: "string",
      description:
        "ID of the property this entity belongs to. Optional — used as a per-document filter inside the org-scoped database.",
    },
    type: {
      type: "string",
      enum: ["ticket"],
      default: "ticket",
    },
    number: {
      type: "string",
      description: "The number of the ticket.",
    },
    issueId: {
      type: "string",
      description: "The ID of the issue that this ticket is associated with.",
    },
    parentAutomationId: {
      type: "string",
      description: "The ID of the automation that created this ticket.",
    },
    serviceContract: {
      type: "object",
      description:
        "The Service contract Ticket schedule that minted this ticket. Written once by the schedule's own run and shown to Kohost staff only.",
      required: ["id", "automationId"],
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          description: "The ID of the service contract.",
        },
        automationId: {
          type: "string",
          description: "The ID of the ticket schedule that minted the ticket.",
        },
        name: {
          type: "string",
          description:
            "The contract's current name, resolved when the ticket is read. Never stored.",
        },
      },
    },
    conversation: {
      type: "array",
      default: [],
      description: "The conversation history of the ticket.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "discriminator", "timestamp", "body", "author"],
        properties: {
          id: {
            type: "string",
            description: "The ID of the message.",
          },
          discriminator: {
            type: "string",
            enum: [
              "message",
              "opened",
              "assigned",
              "rated",
              "scheduled",
              "collaboratorAdded",
              "collaboratorRemoved",
              "statusChanged",
              "priorityChanged",
              "scheduleDateChanged",
              "locationChanged",
              "issueChanged",
              "nudged",
              "approvalRequested",
              "approvalApproved",
              "approvalDenied",
              "workScheduled",
              "workRescheduled",
              "workCanceled",
              "workCompleted",
              "workNotCompleted",
              "workVerificationCleared",
              "costRecorded",
              "costPriceChanged",
              "costVoided",
              "awaitingResponse",
              "awaitingResponseCleared",
            ],
            default: "message",
            description: "The discriminator of the message.",
          },
          isInternal: {
            type: "boolean",
            description:
              "Whether the message is internal to the assignedTo and collaborators. Internal messages are not visible to the requester.",
            default: false,
          },
          author: {
            type: "object",
            additionalProperties: false,
            required: ["id", "discriminator", "name"],
            properties: {
              id: {
                type: "string",
                description: "The ID of the author of the message.",
              },
              discriminator: {
                type: "string",
                enum: ["user", "vendor", "system"],
                description: "The discriminator of the author of the message.",
              },
              name: {
                type: "string",
                description: "The name of the author of the message.",
              },
            },
          },
          timestamp: {
            $ref: "definitions.json#/definitions/date",
            description: "The ISO 8601 timestamp of the message.",
          },
          body: {
            type: "string",
            description: "The body of the message.",
          },
          parsedBody: {
            type: "object",
            additionalProperties: false,
            description:
              "An object containing the parsed body of the message for mentions.",
            properties: {
              content: {
                type: "array",
                minItems: 1,
                description:
                  "Rich-text block nodes (ADR 0012). Present = rich message: `body` is the server-derived plain-text projection of this tree, and the legacy text/mentions fields are not written.",
                items: {
                  anyOf: [
                    richTextParagraphNode,
                    richTextBulletListNode,
                    richTextOrderedListNode,
                  ],
                },
              },
              text: {
                type: "string",
                description: "The mention text (legacy tokenized format).",
              },
              mentions: {
                type: "array",
                default: [],
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: [
                    "discriminator",
                    "id",
                    "index",
                    "length",
                    "originalText",
                  ],
                  properties: {
                    id: {
                      type: "string",
                      description: "The ID of the mention.",
                    },
                    discriminator: {
                      type: "string",
                      enum: ["user", "vendor", "system"],
                      description:
                        "The discriminator of entity that was mentioned.",
                    },
                    index: {
                      type: "integer",
                      description: "The index of the mention in the message.",
                    },
                    length: {
                      type: "integer",
                      description: "The length of the mention in the message.",
                    },
                    originalText: {
                      type: "string",
                      description: "The original text of the mention.",
                    },
                  },
                },
              },
            },
          },
          statusChanged: {
            type: "object",
            additionalProperties: false,
            required: ["from", "to"],
            description:
              "Structured status transition for `statusChanged` entries. Lets consumers detect reopens (from solved/closed to open) without parsing the body text.",
            properties: {
              from: {
                type: "string",
                enum: ["open", "pending", "solved", "closed"],
                description: "The status the ticket transitioned from.",
              },
              to: {
                type: "string",
                enum: ["open", "pending", "solved", "closed"],
                description: "The status the ticket transitioned to.",
              },
            },
          },
          awaitingResponse: {
            type: "object",
            additionalProperties: false,
            required: ["awaiting"],
            description:
              "Legacy. Earlier releases announced the Awaiting response marker in the conversation; the marker now lives only in the ticket's `awaitingResponse` slot and no new entries of this kind are written.",
            properties: {
              awaiting: {
                type: "object",
                additionalProperties: false,
                required: ["id", "discriminator", "name"],
                properties: {
                  id: { type: "string" },
                  discriminator: { type: "string", enum: ["user"] },
                  name: { type: "string" },
                },
              },
              messageId: {
                type: ["string", "null"],
                default: null,
                description:
                  "The conversation message this marker was sent with, when the composer set both in one write.",
              },
            },
          },
          awaitingResponseCleared: {
            type: "object",
            additionalProperties: false,
            required: ["reason"],
            description:
              "Legacy. Earlier releases announced the end of a wait in the conversation; no new entries of this kind are written.",
            properties: {
              reason: {
                type: "string",
                enum: ["explicit", "left"],
              },
            },
          },
          readBy: {
            type: "array",
            default: [],
            items: {
              type: "string",
            },
            description: "The IDs of the users who have read the message.",
          },
          media: {
            anyOf: [{ $ref: "mediaFile.json" }, { type: "null" }],
            description: "The media file associated with the message.",
          },
          attachments: {
            type: "array",
            items: { $ref: "mediaFile.json" },
            description:
              "Files attached to the message. Supersedes the singular media.",
          },
        },
      },
    },
    subject: {
      type: "string",
      description: "The subject of the ticket.",
    },
    openedBy: {
      type: "object",
      additionalProperties: false,
      required: ["id", "discriminator", "name"],
      properties: {
        id: {
          type: "string",
        },
        discriminator: {
          type: "string",
          enum: ["user", "system"],
        },
        name: {
          type: "string",
        },
      },
    },
    requester: {
      type: "object",
      additionalProperties: false,
      required: ["id", "discriminator", "name"],
      properties: {
        id: {
          type: "string",
          description: "The ID of the requester.",
        },
        discriminator: {
          type: "string",
          enum: ["user", "vendor", "system", "device"],
          description: "The discriminator of the requester.",
        },
        name: {
          type: "string",
          description: "The name of the requester.",
        },
        photo: {
          anyOf: [
            { $ref: "mediaFile.json" },
            { type: "null" },
            { type: "string" },
          ],
          description: "The photo of the requester.",
        },
      },
    },
    assignedTo: {
      type: ["object", "null"],
      default: null,
      additionalProperties: false,
      required: ["id", "discriminator", "name"],
      properties: {
        id: {
          type: "string",
          description: "The ID of the assigned to.",
        },
        discriminator: {
          type: "string",
          enum: ["user", "vendor"],
          description: "The discriminator of the assigned to.",
        },
        name: {
          type: "string",
          description: "The name of the assigned to.",
        },
        photo: {
          anyOf: [
            { $ref: "mediaFile.json" },
            { type: "null" },
            { type: "string" },
          ],
          description: "The photo of the assigned to.",
        },
      },
    },
    notify: {
      type: "array",
      description:
        "A list of entities to notify when this ticket is created or resolved.",
      default: [],
      items: {
        type: "object",
        required: ["id", "discriminator"],
        additionalProperties: false,
        properties: {
          id: {
            type: "string",
            description: "The ID of the entity to notify.",
          },
          discriminator: {
            type: "string",
            enum: ["user"],
          },
        },
      },
    },
    collaborators: {
      type: "array",
      default: [],
      description: "A list of entities who will collaborate on this ticket.",
      items: {
        type: "object",
        required: ["id", "name", "discriminator"],
        additionalProperties: false,
        properties: {
          id: {
            type: "string",
          },
          name: {
            type: "string",
          },
          discriminator: {
            type: "string",
            enum: ["user", "vendor"],
          },
        },
      },
    },
    location: {
      type: "object",
      required: ["discriminator", "name"],
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
        },
        discriminator: {
          type: "string",
          enum: ["space", "property", "customText"],
        },
        name: {
          type: "string",
        },
      },
    },
    status: {
      type: "string",
      enum: ["open", "pending", "solved", "closed"],
      default: "open",
    },
    priority: {
      type: "string",
      enum: ["low", "normal", "high", "critical"],
      default: "normal",
    },
    priorityRank: {
      type: "integer",
      minimum: 1,
      maximum: 4,
      description:
        "Server-derived numeric rank of priority (low=1, normal=2, high=3, critical=4). Denormalized to support priority sorting; never set by clients.",
    },
    reopenCount: {
      type: "integer",
      minimum: 0,
      default: 0,
      description:
        'Server-derived count of transitions back to "open" that followed a solve/close. reopenCount > 0 answers "was this ticket ever reopened?" in O(1); maintained at the repository layer across every status-write path. Never set by clients.',
    },
    work: {
      type: "array",
      default: [],
      description:
        "Work items scheduled on the ticket: who is coming, when, and what for. Many per ticket, including repeat visits by the same performer. Carries no lifecycle status — the conversation log is the history, and only a Facilities Manager's verification says whether a past-dated visit happened. Never redacted; vendor identity is already public in assignment.",
      items: workItemSchema,
    },
    costs: {
      type: "array",
      default: [],
      description:
        "Cost line items recorded on the ticket. Each entry stores the customer price and the vendor cost side by side and keeps them independent: the price is seeded from the estimate and markup at recording, and nothing about the vendor side moves it afterwards. Every entry arrives as either the full vendor shape or the redacted price-only shape depending on whether the viewer may see the cost split.",
      items: {
        oneOf: [fullCostEntrySchema, redactedCostEntrySchema],
      },
    },
    approvals: {
      type: "array",
      default: [],
      description:
        "Approval request history for the ticket. At most one pending record at a time; records are immutable once decided (enforced by use cases).",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "amount", "approverUserIds", "status", "requestedAt"],
        properties: {
          id: {
            type: "string",
            description: "The ID of the approval record.",
          },
          amount: {
            type: "integer",
            minimum: 0,
            description:
              "The ticket's customer price total in integer cents, frozen at request time.",
          },
          approverUserIds: {
            type: "array",
            minItems: 1,
            items: {
              type: "string",
            },
            description:
              "The effective approver set for this request, frozen at request time.",
          },
          status: {
            type: "string",
            enum: ["pending", "approved", "denied"],
            default: "pending",
          },
          requestedAt: {
            $ref: "definitions.json#/definitions/date",
            description: "When the approval was requested.",
          },
          requestedBy: {
            type: ["string", "null"],
            default: null,
            description:
              "The ID of the user whose write created this request, frozen at request time. Null when the write was not user-attributable.",
          },
          decidedBy: {
            type: ["string", "null"],
            default: null,
            description:
              "The ID of the approver who decided the request, or of the staff member who recorded the client's approval.",
          },
          decidedAt: {
            anyOf: [
              { $ref: "definitions.json#/definitions/date" },
              { type: "null" },
            ],
            default: null,
            description: "When the request was decided.",
          },
          comment: {
            type: ["string", "null"],
            default: null,
            description:
              "The decider's comment. Required on deny and on a recorded approval (the reason), optional on approve (enforced by use cases).",
          },
          recordedByStaff: {
            type: "boolean",
            description:
              "True when Facilities staff on the ticket or a Kohost SuperAdmin recorded the client's approval given outside the platform; absent or false otherwise. `decidedBy` is then the staff member and `comment` the reason.",
          },
        },
      },
    },
    dneAmount: {
      type: ["integer", "null"],
      minimum: 0,
      description:
        "The effective do-not-exceed amount in integer cents the approval gate compares against, resolved per read from the organization and property Concierge settings. Never stored on the document and never set by clients; absent on payloads where it could not be resolved. Viewer-independent: the DNE is the customer's own contract term, so org-side viewers see it.",
    },
    stages: {
      type: "array",
      description:
        "The Stages the ticket carries, in the fixed chip order. Derived at read time from the ticket's own facts, never stored and never set by clients, and absent for every viewer outside Kohost's facilities staff. An `open` ticket carries only work Stages and may carry several at once; a `solved` ticket carries at most `unreconciled`, while any of its approved costs is unreconciled (a cost awaiting or denied approval, or missing only its billing category, does not hold it); `closed` and `pending` tickets carry none.",
      items: {
        type: "string",
        enum: [
          "awaitingClientApproval",
          "awaitingClientResponse",
          "awaitingVendorPricing",
          "awaitingScheduling",
          "vendorScheduled",
          "resolveReady",
          "unreconciled",
        ],
      },
    },
    unreconciled: {
      type: "array",
      description:
        "What holds a `solved` ticket at the `unreconciled` Stage: one entry per unreconciled cost, naming its blocker. Derived at read time, never stored and never set by clients, and present only where `stages` is.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["reason", "costId", "workItemId"],
        properties: {
          reason: {
            type: "string",
            enum: [
              "awaitingPricing",
              "awaitingInvoice",
              "approvalDenied",
              "approvalPending",
              "actual",
              "category",
            ],
          },
          costId: { type: ["string", "null"] },
          workItemId: { type: ["string", "null"] },
        },
      },
    },
    approvalState: {
      type: "string",
      enum: ["clear", "awaitingApproval", "denied"],
      default: "clear",
      description:
        "Server-maintained denormalization of the approval gate, updated on every cost or approval write (reopenCount pattern) so queue filters get O(1) access. Never set by clients.",
    },
    awaitingResponse: {
      type: ["object", "null"],
      default: null,
      additionalProperties: false,
      required: ["author", "awaiting", "since"],
      description:
        "A Kohost Facilities agent's private note that they are waiting on a reply, from one named participant outside Kohost's side or from anyone outside it. Served only to the Facilities Managers; every other viewer receives null. A named wait ends when anyone other than its author posts a public message or when the awaited person leaves the ticket; an anyone wait ends when someone outside Kohost's side posts a public message. Either ends when a Facilities Manager clears it. Written only through SetAwaitingResponse and ClearAwaitingResponse.",
      properties: {
        author: {
          type: "object",
          additionalProperties: false,
          required: ["id", "discriminator", "name"],
          description: "Who set the marker.",
          properties: {
            id: { type: "string" },
            discriminator: {
              type: "string",
              enum: ["user", "vendor", "system"],
            },
            name: { type: "string" },
          },
        },
        awaiting: {
          type: ["object", "null"],
          additionalProperties: false,
          required: ["id", "discriminator", "name"],
          description:
            "The person the ticket is waiting on. Null when the wait is on anyone outside Kohost's side rather than one named person.",
          properties: {
            id: { type: "string" },
            discriminator: { type: "string", enum: ["user"] },
            name: { type: "string" },
          },
        },
        since: {
          $ref: "definitions.json#/definitions/date",
          description: "When the marker was set.",
        },
        expectedOn: {
          type: ["string", "null"],
          pattern: "^\\d{4}-\\d{2}-\\d{2}$",
          default: null,
          description:
            "The Reply-expected date: the calendar day the Facilities Manager " +
            "expects the reply by, as YYYY-MM-DD read in the property's timezone. Required " +
            "on every new marker; null on markers set before the date existed.",
        },
        messageId: {
          type: ["string", "null"],
          default: null,
          description:
            "Legacy. Earlier releases linked the marker to the message it was sent with; no longer written.",
        },
      },
    },
    tags: {
      type: "array",
      default: [],
      items: {
        type: "string",
      },
    },
    rating: {
      type: "number",
      minimum: 0,
      maximum: 5,
    },
    ratingComment: {
      type: "string",
    },
    scheduleDate: {
      $ref: "definitions.json#/definitions/date",
    },
    createdAt: {
      $ref: "definitions.json#/definitions/date",
    },
    updatedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    solvedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    lastMessageAt: {
      $ref: "definitions.json#/definitions/date",
      description:
        "Server-derived timestamp of the latest conversation message; initialized to createdAt when no message exists. Denormalized to support recency sorting; never set by clients.",
    },
    closedAt: {
      $ref: "definitions.json#/definitions/date",
    },
    deletedAt: {
      $ref: "definitions.json#/definitions/date",
    },
  },
} as const;

type TicketSchemaBase = FromSchema<
  typeof ticketSchema,
  {
    references: [typeof defs, typeof mediaFileSchema];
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

/** A stored cost entry: the full shape, with `price`, `estimate` and `markup`. */
export type TicketCostEntry = Extract<
  NonNullable<TicketSchemaBase["costs"]>[number],
  { estimate: unknown }
>;

/** One scheduled performance of work on a ticket. */
export type TicketWorkItem = NonNullable<TicketSchemaBase["work"]>[number];

/** One derived Stage a ticket may carry. The API's `resolveStages` owns the rules. */
export type TicketStage = NonNullable<TicketSchemaBase["stages"]>[number];

/** One cost or Work item holding a solved ticket at the `unreconciled` Stage. */
export type TicketUnreconciledItem = NonNullable<
  TicketSchemaBase["unreconciled"]
>[number];

/** One append-only billing review entry on a stored cost entry. */
export type TicketCostBillingReviewEntry = NonNullable<
  TicketCostEntry["billingReview"]
>[number];

export type TicketSchema = Omit<TicketSchemaBase, "costs"> & {
  costs?: TicketCostEntry[];
};

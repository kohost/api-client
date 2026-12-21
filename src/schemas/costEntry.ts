// Hosts spread these consts into their own `properties` and `required` rather
// than `$ref`-ing this file: draft-07 resolves `allOf` against
// `additionalProperties: false` per subschema, so a composed entry would
// reject every field the other half declared, and `FromSchema` derives
// nothing useful from a reference it cannot inline.

const moneyProperties = {
  amount: {
    type: "integer",
    minimum: 0,
    description: "The amount in integer cents.",
  },
  recordedBy: {
    type: "string",
    description: "The ID of the user who recorded the amount.",
  },
  recordedAt: {
    $ref: "definitions.json#/definitions/date",
    description: "When the amount was recorded.",
  },
} as const;

const moneyRequired = ["amount", "recordedBy", "recordedAt"] as const;

const money = (description: string) =>
  ({
    type: "object",
    additionalProperties: false,
    required: moneyRequired,
    description,
    properties: moneyProperties,
  }) as const;

/**
 * The same phase on a host that admits a Pending cost, where `null` means the
 * amount is not known yet. Only the ticket cost entry takes this shape: a
 * ticket is what vendor pricing is awaited on.
 */
export const nullableMoney = (description: string) =>
  ({
    type: ["object", "null"],
    additionalProperties: false,
    required: moneyRequired,
    default: null,
    description,
    properties: moneyProperties,
  }) as const;

/**
 * The append-only billing review history, over whichever actions the host
 * admits. A ticket cost can be voided (withdrawn from the customer); a
 * standalone cost has no ticket to withdraw it from, so its history stops at
 * write-offs and divergence acknowledgements.
 */
export const costBillingReview = <const Actions extends readonly string[]>(
  actions: Actions,
) =>
  ({
    type: "array",
    default: [],
    description:
      "Append-only billing review history for the entry (approval-history " +
      "pattern): reversible write-offs, and billed-vs-price divergence " +
      "acknowledgements. Internal, redacted org-side.",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["id", "action", "performedAt"],
      properties: {
        id: {
          type: "string",
          description: "The ID of the billing review entry.",
        },
        action: {
          type: "string",
          enum: actions,
        },
        performedBy: {
          type: ["string", "null"],
          default: null,
          description:
            "The ID of the user whose write appended this entry. Null when " +
            "the write was not user-attributable.",
        },
        performedAt: {
          $ref: "definitions.json#/definitions/date",
          description: "When the entry was appended.",
        },
        note: {
          type: ["string", "null"],
          default: null,
          description: "Free-text rationale for the action.",
        },
        billedAmount: {
          type: "integer",
          minimum: 0,
          description:
            "divergenceAcknowledged only: the amount a bill line already " +
            "charged for this entry, in integer cents, frozen at ack time.",
        },
        priceAmount: {
          type: "integer",
          minimum: 0,
          description:
            "divergenceAcknowledged only: the entry's stored customer price " +
            "in integer cents at ack time. A divergence is a billed line " +
            "that no longer matches the price behind it — a price corrected " +
            "after the cost was claimed — so the ack silences this one pair " +
            "and any later price move re-flags it. A vendor actual arriving " +
            "after billing is not a divergence: it moves margin, not what " +
            "the customer owes.",
        },
      },
    },
  }) as const;

/**
 * Kohost's private bookkeeping on a Cost ledger row: the Ledger note and the
 * Vendor payment. Every row kind carries both beside its vendor invoice, so a
 * Manual line spreads these in too. Editable in any state, never attributed,
 * and never part of a redacted projection.
 */
export const ledgerAnnotationProperties = {
  note: {
    type: ["string", "null"],
    maxLength: 1000,
    default: null,
    description:
      "The Ledger note: Kohost's free-text note on the row, overwritten on " +
      "edit with no attribution. Internal, redacted org-side.",
  },
  vendorPayment: {
    type: ["object", "null"],
    additionalProperties: false,
    required: ["paidOn"],
    default: null,
    description:
      "The Vendor payment: Kohost has paid the vendor for this row. Only a " +
      "row with a vendor actual above zero carries one, and while it does " +
      "that actual cannot be cleared or zeroed and the row cannot be voided " +
      "or deleted. Gates nothing on the customer side. An object so it can " +
      "grow a reference and amount. Internal, redacted org-side.",
    properties: {
      paidOn: {
        type: "string",
        pattern: "^\\d{4}-\\d{2}-\\d{2}$",
        description: "The calendar day the vendor was paid, as YYYY-MM-DD.",
      },
    },
  },
} as const;

export const costEntryRequired = [
  "id",
  "description",
  "currency",
  "price",
  "estimate",
  "markup",
] as const;

export const costEntryProperties = {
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
  state: {
    type: "string",
    enum: ["draft", "recorded"],
    description:
      "Whether the entry is a Draft cost or a recorded one. A Draft cost is " +
      "Kohost's working note of what a Vendor charged: it counts toward " +
      "nothing, tells no one, and is dropped whole from every redacted " +
      "projection. Every draft is written saying so: an entry with no state " +
      "is a recorded cost from before entries carried one, and is read as " +
      "recorded. Only a ticket cost entry can be a draft.",
  },
  price: money(
    "The authoritative customer price — what the org is charged, what the " +
      "approval gate totals, and what a bill line bills. Seeded at recording " +
      "from the estimate and the markup, and from then on independent of all " +
      "three: editing `estimate`, `actual`, or `markup` never moves it. Only " +
      "an explicit price write does.",
  ),
  estimate: money("The vendor cost estimate phase of the entry."),
  actual: money(
    "The settled vendor cost, recorded once the vendor's figure is known.",
  ),
  markup: {
    type: "object",
    additionalProperties: false,
    required: ["percent"],
    properties: {
      percent: {
        type: "number",
        description:
          "Markup percent the price was derived at, uncapped in either " +
          "direction. Context for how the price was arrived at, not the " +
          "source of truth for any amount: `price` is stored, so re-keying " +
          "this percent prices nothing. A biller may charge under the vendor " +
          "cost as a deliberate comp, and this records that as the negative " +
          "percent it is rather than as a floor of zero the price never came " +
          "from.",
      },
      custom: {
        type: "boolean",
        default: false,
        description:
          "Whether the percent was overridden by hand rather than keyed from " +
          "the configured markup tiers. Custom percents are never re-keyed on " +
          "estimate edits.",
      },
    },
  },
  vendorId: {
    type: ["string", "null"],
    default: null,
    description:
      "The Vendor the charge is owed to. A plain reference — no rollups — " +
      "resolved inside the entry's own organization. Customer-facing: " +
      "survives redaction, since naming the vendor reveals no cost.",
  },
  vendorName: {
    type: ["string", "null"],
    description:
      "The vendor's name, denormalized whenever `vendorId` is written so " +
      "every viewer can name the vendor engaged, including a Kohost managed " +
      "vendor the viewer cannot list. Absent when the entry names no vendor. " +
      "Survives redaction with `vendorId`.",
  },
  categoryId: {
    type: ["string", "null"],
    default: null,
    description:
      "The billing category classifying this cost. `AddBillLine` snapshots " +
      "it onto the claiming line, which owns its own category from then on. " +
      "Internal, redacted org-side with the rest of the cost split.",
  },
  vendorInvoices: {
    type: "array",
    items: { $ref: "mediaFile.json" },
    default: [],
    description:
      "The vendor's paperwork backing the entry's amounts — an invoice plus " +
      "whatever came with it. Internal: the file-store cannot enforce " +
      "reads limited to Facilities Managers, so the boundary is this field " +
      "living on the full shape only, and the redacted projection never " +
      "carries it.",
  },
  vendorInvoiceNumber: {
    type: ["string", "null"],
    default: null,
    description:
      "The vendor's own invoice number. Internal, redacted org-side like the " +
      "rest of the cost split.",
  },
  ...ledgerAnnotationProperties,
  billId: {
    type: ["string", "null"],
    default: null,
    description:
      "Backlink to the bill whose draft claimed this cost as a line. Written " +
      "when a draft bill adds the line, cleared on line removal, draft " +
      "delete, or bill void; a claimed cost leaves the uninvoiced pool, " +
      "making double-invoicing structurally impossible. Server-maintained at " +
      "the repository, never set by clients.",
  },
  writtenOff: {
    type: "boolean",
    default: false,
    description:
      "Server-maintained denormalization of billingReview (approvalState " +
      "pattern): true after a writtenOff entry until a reinstated entry " +
      "follows. A written-off cost leaves the uninvoiced pool. Never set by " +
      "clients.",
  },
  billingReview: costBillingReview([
    "writtenOff",
    "reinstated",
    "divergenceAcknowledged",
  ]),
} as const;

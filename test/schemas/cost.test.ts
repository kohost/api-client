import { Ajv } from "ajv";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";

import { costSchema } from "../../src/schemas/cost";
import defs from "../../src/schemas/definitions";
import { mediaFileSchema } from "../../src/schemas/mediaFile";

function compileCostValidator() {
  const ajv = new Ajv({
    allErrors: true,
    useDefaults: true,
    strict: false,
    allowMatchingProperties: true,
    allowUnionTypes: true,
    strictRequired: false,
    discriminator: true,
    schemas: [defs, mediaFileSchema, costSchema],
  });
  addFormats(ajv);
  return ajv.compile({ $ref: "cost.json" });
}

const cost = {
  id: "cst_1",
  type: "cost",
  source: "adhoc",
  organizationId: "org_1",
  description: "Monthly filter delivery",
  currency: "USD",
  price: {
    amount: 12000,
    recordedBy: "usr_1",
    recordedAt: "2026-07-21T00:00:00.000Z",
  },
  estimate: {
    amount: 10000,
    recordedBy: "usr_1",
    recordedAt: "2026-07-21T00:00:00.000Z",
  },
  markup: { percent: 20, custom: false },
};

describe("cost document", () => {
  it("accepts an entry recorded by a biller", () => {
    expect(compileCostValidator()(cost)).toBe(true);
  });

  it("is only ever recorded, and is never given a state it did not carry", () => {
    const validate = compileCostValidator();
    expect(validate({ ...cost, state: "recorded" })).toBe(true);
    expect(validate({ ...cost, state: "draft" })).toBe(false);

    const doc: Record<string, unknown> = { ...cost };
    expect(validate(doc)).toBe(true);
    expect("state" in doc).toBe(false);
  });

  it("stamps the source when the write leaves it out", () => {
    const validate = compileCostValidator();
    const { source, ...withoutSource } = cost;
    void source;
    const doc: Record<string, unknown> = { ...withoutSource };
    expect(validate(doc)).toBe(true);
    expect(doc.source).toBe("adhoc");
  });

  it("accepts a contract line with the periods that landed on it", () => {
    const validate = compileCostValidator();
    const line = {
      ...cost,
      source: "contract",
      serviceContractId: "sc_1",
      splitId: "spl_1",
      periodStart: "2026-10-01T00:00:00.000Z",
      customerPeriodStarts: [],
      vendorPeriodStarts: ["2026-10-01T00:00:00.000Z"],
      price: { ...cost.price, amount: 0 },
    };
    expect(validate(line)).toBe(true);
  });

  it("requires the organization the entry is billed to", () => {
    const validate = compileCostValidator();
    const { organizationId, ...unstamped } = cost;
    void organizationId;
    expect(validate(unstamped)).toBe(false);
  });

  it("accepts a below-cost price and the negative markup behind it", () => {
    const validate = compileCostValidator();
    const comped = {
      ...cost,
      price: { ...cost.price, amount: 8000 },
      markup: { percent: -20, custom: true },
    };
    expect(validate(comped)).toBe(true);
  });

  it("rejects a voided billing review entry", () => {
    const validate = compileCostValidator();
    const voided = {
      ...cost,
      billingReview: [
        {
          id: "rev_1",
          action: "voided",
          performedAt: "2026-07-22T00:00:00.000Z",
        },
      ],
    };
    expect(validate(voided)).toBe(false);
  });

  it("accepts a write-off and its reinstatement", () => {
    const validate = compileCostValidator();
    const reviewed = {
      ...cost,
      writtenOff: false,
      billingReview: [
        {
          id: "rev_1",
          action: "writtenOff",
          performedAt: "2026-07-22T00:00:00.000Z",
          note: "Absorbed",
        },
        {
          id: "rev_2",
          action: "reinstated",
          performedAt: "2026-07-23T00:00:00.000Z",
        },
      ],
    };
    expect(validate(reviewed)).toBe(true);
  });

  it("rejects the ticket-only fields", () => {
    const validate = compileCostValidator();
    expect(validate({ ...cost, workItemId: "wrk_1" })).toBe(false);
    expect(validate({ ...cost, voided: true })).toBe(false);
  });
});

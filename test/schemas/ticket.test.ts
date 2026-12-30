import { Ajv } from "ajv";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";

import defs from "../../src/schemas/definitions";
import { mediaFileSchema } from "../../src/schemas/mediaFile";
import { ticketSchema } from "../../src/schemas/ticket";

function compileEntryValidator(pointer: string) {
  const ajv = new Ajv({
    allErrors: true,
    useDefaults: true,
    strict: false,
    allowMatchingProperties: true,
    allowUnionTypes: true,
    strictRequired: false,
    discriminator: true,
    schemas: [defs, mediaFileSchema, ticketSchema],
  });
  addFormats(ajv);
  return ajv.compile({ $ref: pointer });
}

const compileCostEntryValidator = () =>
  compileEntryValidator("ticket.json#/properties/costs/items");

const compileWorkItemValidator = () =>
  compileEntryValidator("ticket.json#/properties/work/items");

const fullCostEntry = {
  id: "cost_1",
  description: "HVAC part",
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

const redactedCostEntry = {
  id: "cost_1",
  description: "HVAC part",
  currency: "USD",
  price: fullCostEntry.price,
  vendorId: "vnd_1",
  vendorName: "Ace Plumbing",
  voided: false,
  settled: false,
};

describe("ticket cost entry wire shapes", () => {
  it.each([
    ["a full entry", fullCostEntry, [true, false]],
    [
      "a full Pending cost",
      { ...fullCostEntry, price: null, estimate: null },
      [true, false],
    ],
    ["a redacted entry", redactedCostEntry, [false, true]],
    [
      "a redacted Pending cost",
      { ...redactedCostEntry, price: null },
      [false, true],
    ],
  ])("matches %s with one branch only", (_what, entry, matches) => {
    const branches = [0, 1].map((index) =>
      compileEntryValidator(
        `ticket.json#/properties/costs/items/oneOf/${index}`,
      ),
    );
    // A copy: a branch compiled alone fills its defaults in.
    expect(
      branches.map((validate) => validate(structuredClone(entry))),
    ).toEqual(matches);
  });

  it("accepts the redacted shape an org-side viewer receives, priced or pending", () => {
    const validate = compileCostEntryValidator();
    expect(validate(redactedCostEntry)).toBe(true);
    expect(validate({ ...redactedCostEntry, price: null })).toBe(true);
  });

  it("accepts a Draft cost: the vendor's side, no customer price, who drafted it", () => {
    const validate = compileCostEntryValidator();
    const drafted = {
      ...fullCostEntry,
      state: "draft",
      price: null,
      draftedAt: "2026-07-21T00:00:00.000Z",
      draftedBy: "usr_1",
    };
    expect(validate(drafted)).toBe(true);
    expect(validate({ ...fullCostEntry, state: "recorded" })).toBe(true);
  });

  it("rejects a state that is neither draft nor recorded", () => {
    const validate = compileCostEntryValidator();
    expect(validate({ ...fullCostEntry, state: "proposed" })).toBe(false);
  });

  it("never fills in a state: an entry without one stays without", () => {
    const validate = compileCostEntryValidator();
    const entry: Record<string, unknown> = { ...fullCostEntry };
    expect(validate(entry)).toBe(true);
    expect("state" in entry).toBe(false);
  });

  it("has no state on the redacted shape", () => {
    const validate = compileCostEntryValidator();
    expect(validate({ ...redactedCostEntry, state: "draft" })).toBe(false);
  });

  it("rejects a full shape missing the stored price", () => {
    const validate = compileCostEntryValidator();
    const { price, ...withoutPrice } = fullCostEntry;
    void price;
    expect(validate(withoutPrice)).toBe(false);
  });

  it("accepts a below-cost price and the negative markup behind it", () => {
    const validate = compileCostEntryValidator();
    const comped = {
      ...fullCostEntry,
      price: { ...fullCostEntry.price, amount: 8000 },
      markup: { percent: -20, custom: true },
    };
    expect(validate(comped)).toBe(true);
  });

  it("accepts the full shape carrying vendor and work item references", () => {
    const validate = compileCostEntryValidator();
    const withReferences = {
      ...fullCostEntry,
      vendorId: "vnd_1",
      workItemId: "wrk_1",
    };
    expect(validate(withReferences)).toBe(true);
  });

  it("rejects a redacted entry carrying a work item reference", () => {
    const validate = compileCostEntryValidator();
    expect(validate({ ...redactedCostEntry, workItemId: "wrk_1" })).toBe(false);
  });

  it("rejects an entry that mixes vendor and redacted fields", () => {
    const validate = compileCostEntryValidator();
    expect(validate({ ...redactedCostEntry, markup: { percent: 20 } })).toBe(
      false,
    );
    expect(validate({ ...fullCostEntry, price: 12000 })).toBe(false);
  });

  it("rejects an entry carrying neither vendor estimate nor price", () => {
    const validate = compileCostEntryValidator();
    expect(
      validate({ id: "cost_1", description: "HVAC part", currency: "USD" }),
    ).toBe(false);
  });
});

const workItem = {
  id: "wrk_1",
  performer: { id: "vnd_1", discriminator: "vendor", name: "Ace Plumbing" },
  date: "2026-07-31",
  time: "10:00",
  scheduledBy: "usr_1",
  scheduledAt: "2026-07-24T14:02:11.000Z",
};

describe("ticket work item wire shape", () => {
  it("accepts a timed vendor booking", () => {
    expect(compileWorkItemValidator()(workItem)).toBe(true);
  });

  it("accepts a day-only booking, with the time absent or null", () => {
    const validate = compileWorkItemValidator();
    const { time, ...dayOnly } = workItem;
    void time;
    expect(validate(dayOnly)).toBe(true);
    expect(validate({ ...workItem, time: null })).toBe(true);
  });

  it("admits a user performer so staff can perform work without a migration", () => {
    const validate = compileWorkItemValidator();
    expect(
      validate({
        ...workItem,
        performer: { id: "usr_2", discriminator: "user", name: "Sam Diaz" },
      }),
    ).toBe(true);
  });

  it("requires a performer", () => {
    const { performer, ...withoutPerformer } = workItem;
    void performer;
    expect(compileWorkItemValidator()(withoutPerformer)).toBe(false);
  });

  it("accepts Pending work, which carries a Blocked-until date and no date", () => {
    const validate = compileWorkItemValidator();
    const { date, time, ...undated } = workItem;
    void date;
    void time;
    expect(validate({ ...undated, blockedUntil: "2026-08-05" })).toBe(true);
    expect(
      validate({ ...undated, date: null, blockedUntil: "2026-08-05" }),
    ).toBe(true);
  });

  it("rejects a date that is not wall-clock YYYY-MM-DD", () => {
    const validate = compileWorkItemValidator();
    expect(validate({ ...workItem, date: "07/31/2026" })).toBe(false);
    expect(validate({ ...workItem, date: "2026-07-31T00:00:00.000Z" })).toBe(
      false,
    );
  });

  it("rejects a time that is not 24-hour HH:mm", () => {
    const validate = compileWorkItemValidator();
    expect(validate({ ...workItem, time: "10:00AM" })).toBe(false);
    expect(validate({ ...workItem, time: "24:00" })).toBe(false);
  });
});

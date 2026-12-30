import { describe, expect, it } from "vitest";

import {
  DIVISION_KEYS,
  getServiceCategory,
  getVendorCategory,
  isServiceCategoryKey,
  isVendorCategoryKey,
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_KEYS,
  suggestedVendorCategories,
  VENDOR_CATEGORY_KEYS,
} from "../../src/lib/categories";

describe("Divisions, service categories and vendor categories", () => {
  it("have unique keys within each list", () => {
    for (const keys of [
      DIVISION_KEYS,
      SERVICE_CATEGORY_KEYS,
      VENDOR_CATEGORY_KEYS,
    ]) {
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("name a real Division and real vendor categories from every service category", () => {
    for (const category of SERVICE_CATEGORIES) {
      expect(DIVISION_KEYS).toContain(category.division);
      for (const key of category.vendorCategories) {
        expect(VENDOR_CATEGORY_KEYS).toContain(key);
      }
    }
  });

  it("describe every service category", () => {
    for (const category of SERVICE_CATEGORIES) {
      expect(category.description.trim()).not.toBe("");
    }
  });

  it("recognize only known keys", () => {
    expect(isVendorCategoryKey("locksmith")).toBe(true);
    expect(isVendorCategoryKey("doors")).toBe(false);
    expect(isVendorCategoryKey(undefined)).toBe(false);
    expect(isServiceCategoryKey("doors-access")).toBe(true);
    expect(isServiceCategoryKey("locksmith")).toBe(false);
  });

  it("look up a category by key", () => {
    expect(getVendorCategory("low-voltage-cabling").name).toBe(
      "Low Voltage & Cabling",
    );
    expect(getServiceCategory("vehicle-maintenance")).toMatchObject({
      name: "Vehicle Maintenance",
      division: "transportation",
      managedBy: "facilities-concierge",
    });
    expect(getServiceCategory("software").managedBy).toBeNull();
  });

  it("suggest the vendor categories that do a service category's work", () => {
    expect(
      suggestedVendorCategories("doors-access").map((category) => category.key),
    ).toEqual(["doors-gates", "locksmith", "access-control"]);
    expect(suggestedVendorCategories("software")).toEqual([]);
  });
});

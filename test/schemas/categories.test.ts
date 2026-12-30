import { Ajv } from "ajv";
import { describe, expect, it } from "vitest";

import {
  DIVISIONS,
  SERVICE_CATEGORIES,
  VENDOR_CATEGORIES,
} from "../../src/lib/categories";
import { divisionSchema } from "../../src/schemas/division";
import { serviceCategorySchema } from "../../src/schemas/serviceCategory";
import { vendorCategorySchema } from "../../src/schemas/vendorCategory";

const ajv = new Ajv({ allErrors: true });

describe("Division, service category and vendor category schemas", () => {
  it("accept every code-defined entry", () => {
    const validDivision = ajv.compile(divisionSchema);
    const validServiceCategory = ajv.compile(serviceCategorySchema);
    const validVendorCategory = ajv.compile(vendorCategorySchema);
    for (const division of DIVISIONS)
      expect(validDivision(division)).toBe(true);
    for (const category of SERVICE_CATEGORIES)
      expect(validServiceCategory(category)).toBe(true);
    for (const category of VENDOR_CATEGORIES)
      expect(validVendorCategory(category)).toBe(true);
  });

  it("refuse a service category naming an unknown vendor category", () => {
    const validServiceCategory = ajv.compile(serviceCategorySchema);
    expect(
      validServiceCategory({
        ...SERVICE_CATEGORIES[0],
        vendorCategories: ["doors"],
      }),
    ).toBe(false);
  });
});

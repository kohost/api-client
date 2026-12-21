/**
 * Kohost's Divisions, service categories (kinds of work) and vendor
 * categories (kinds of business), ADR-0031. Code-defined: Vendors and Issues
 * store them by key, so a shipped key is permanent. Relabel or re-describe
 * rather than renaming a key.
 */
export const DIVISIONS = [
  { key: "facilities", name: "Facilities" },
  { key: "safety-security", name: "Safety & Security" },
  { key: "information-technology", name: "Information Technology" },
  { key: "transportation", name: "Transportation" },
  { key: "operations", name: "Operations" },
] as const;

export const VENDOR_CATEGORIES = [
  { key: "access-control", name: "Access Control" },
  { key: "audio-visual", name: "Audio Visual" },
  { key: "auto-repair", name: "Auto Repair" },
  { key: "charter-bus", name: "Charter Bus" },
  { key: "copiers-printers", name: "Copiers & Printers" },
  { key: "courier", name: "Courier" },
  { key: "doors-gates", name: "Doors & Gates" },
  { key: "drywall", name: "Drywall" },
  { key: "electrical", name: "Electrical" },
  { key: "elevators", name: "Elevators" },
  { key: "environmental-abatement", name: "Environmental & Abatement" },
  { key: "equipment-repair", name: "Equipment Repair" },
  { key: "fencing", name: "Fencing" },
  { key: "fire-life-safety", name: "Fire & Life Safety" },
  { key: "flooring", name: "Flooring" },
  { key: "food-service-management", name: "Food Service Management" },
  { key: "general-contracting", name: "General Contracting" },
  { key: "glass-windows", name: "Glass & Windows" },
  { key: "handyman", name: "Handyman" },
  { key: "hvac", name: "HVAC" },
  { key: "it-network", name: "IT & Network" },
  { key: "janitorial", name: "Janitorial" },
  { key: "kitchen-appliances", name: "Kitchen & Appliances" },
  { key: "landscaping", name: "Landscaping" },
  { key: "locksmith", name: "Locksmith" },
  { key: "low-voltage-cabling", name: "Low Voltage & Cabling" },
  { key: "movers", name: "Movers" },
  { key: "painting", name: "Painting" },
  { key: "paving-concrete", name: "Paving & Concrete" },
  { key: "pest-control", name: "Pest Control" },
  { key: "plumbing", name: "Plumbing" },
  { key: "roofing", name: "Roofing" },
  { key: "security-systems", name: "Security Systems" },
  { key: "signage", name: "Signage" },
  { key: "staffing", name: "Staffing" },
  { key: "waste-recycling", name: "Waste & Recycling" },
] as const;

export const SERVICE_CATEGORIES = [
  {
    key: "hvac",
    name: "HVAC",
    description:
      "Heating or air conditioning that isn't working, rooms that are too hot or cold, or a broken thermostat.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["hvac"],
  },
  {
    key: "plumbing",
    name: "Plumbing",
    description:
      "Leaks, clogged drains, and broken toilets, sinks or fountains.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["plumbing"],
  },
  {
    key: "electrical",
    name: "Electrical",
    description:
      "Lights that are out or flickering, dead outlets, or lost power.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["electrical", "low-voltage-cabling"],
  },
  {
    key: "building-repair",
    name: "Building Repair",
    description: "Damaged drywall, ceilings, floors, windows or the roof.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: [
      "general-contracting",
      "handyman",
      "drywall",
      "painting",
      "roofing",
      "flooring",
      "glass-windows",
      "environmental-abatement",
    ],
  },
  {
    key: "custodial",
    name: "Custodial",
    description:
      "Janitorial help with spills, dirty restrooms, trash or restocking.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["janitorial", "waste-recycling"],
  },
  {
    key: "pest-control",
    name: "Pest Control",
    description:
      "Insects, rodents, birds or other animals on campus that need an exterminator.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["pest-control"],
  },
  {
    key: "grounds",
    name: "Grounds",
    description:
      "Landscaping, irrigation, fields, playgrounds, fences or snow removal.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["landscaping", "paving-concrete", "fencing", "signage"],
  },
  {
    key: "equipment",
    name: "Equipment",
    description:
      "Broken kitchen appliances, elevators, gym equipment or bleachers.",
    division: "facilities",
    managedBy: "facilities-concierge",
    vendorCategories: ["kitchen-appliances", "elevators", "equipment-repair"],
  },
  {
    key: "events-setup",
    name: "Events & Setup",
    description:
      "Setting up rooms for events, and moving or storing furniture.",
    division: "facilities",
    managedBy: null,
    vendorCategories: ["movers"],
  },
  {
    key: "doors-access",
    name: "Doors & Access",
    description:
      "Stuck doors or gates, broken locks, keys, badges and card readers.",
    division: "safety-security",
    managedBy: "facilities-concierge",
    vendorCategories: ["doors-gates", "locksmith", "access-control"],
  },
  {
    key: "alarms",
    name: "Alarms",
    description:
      "Fire or intrusion alarms, smoke detectors, false alarms, sprinklers and extinguishers.",
    division: "safety-security",
    managedBy: "facilities-concierge",
    vendorCategories: [
      "fire-life-safety",
      "security-systems",
      "low-voltage-cabling",
    ],
  },
  {
    key: "cctv",
    name: "CCTV",
    description:
      "A security camera that's offline, or a request for recorded footage.",
    division: "safety-security",
    managedBy: "facilities-concierge",
    vendorCategories: ["security-systems", "low-voltage-cabling"],
  },
  {
    key: "safety-concern",
    name: "Safety Concern",
    description: "A hazard, threat, injury or anything else that feels unsafe.",
    division: "safety-security",
    managedBy: null,
    vendorCategories: [],
  },
  {
    key: "printing",
    name: "Printing",
    description:
      "Printers or copiers that won't print, jam, need toner or won't scan.",
    division: "information-technology",
    managedBy: "facilities-concierge",
    vendorCategories: ["copiers-printers"],
  },
  {
    key: "network-internet",
    name: "Network & Internet",
    description:
      "No connection, slow Wi-Fi, or a wired port that doesn't work.",
    division: "information-technology",
    managedBy: null,
    vendorCategories: ["it-network", "low-voltage-cabling"],
  },
  {
    key: "hardware",
    name: "Hardware",
    description:
      "Broken computers, tablets, displays, projectors, phones, PA or bells.",
    division: "information-technology",
    managedBy: null,
    vendorCategories: ["it-network", "audio-visual", "low-voltage-cabling"],
  },
  {
    key: "software",
    name: "Software",
    description:
      "Trouble logging in, resetting a password, email, apps or licenses.",
    division: "information-technology",
    managedBy: null,
    vendorCategories: [],
  },
  {
    key: "vehicle-maintenance",
    name: "Vehicle Maintenance",
    description:
      "Repairs, service or inspections for buses, vans, trailers and carts.",
    division: "transportation",
    managedBy: "facilities-concierge",
    vendorCategories: ["auto-repair"],
  },
  {
    key: "bus-routes",
    name: "Bus Routes",
    description:
      "Changes or problems with routes, stops, riders or late buses.",
    division: "transportation",
    managedBy: null,
    vendorCategories: [],
  },
  {
    key: "field-trips",
    name: "Field Trips",
    description:
      "Requesting a trip and booking its bus, driver and departure time.",
    division: "transportation",
    managedBy: null,
    vendorCategories: ["charter-bus"],
  },
  {
    key: "purchasing",
    name: "Purchasing",
    description:
      "Ordering supplies, raising purchase orders or getting reimbursed.",
    division: "operations",
    managedBy: null,
    vendorCategories: [],
  },
  {
    key: "hr-payroll",
    name: "HR & Payroll",
    description:
      "Questions about leave, pay, benefits or onboarding a new hire.",
    division: "operations",
    managedBy: null,
    vendorCategories: ["staffing"],
  },
  {
    key: "food-service",
    name: "Food Service",
    description:
      "Questions about menus, meal accounts, dietary needs or allergies.",
    division: "operations",
    managedBy: null,
    vendorCategories: ["food-service-management"],
  },
  {
    key: "mail-deliveries",
    name: "Mail & Deliveries",
    description: "Mail, packages, deliveries, or something lost or found.",
    division: "operations",
    managedBy: null,
    vendorCategories: ["courier"],
  },
  {
    key: "scheduling",
    name: "Scheduling",
    description:
      "Booking a room, managing calendars, or outside use of facilities.",
    division: "operations",
    managedBy: null,
    vendorCategories: [],
  },
  {
    key: "student-services",
    name: "Student Services",
    description:
      "Questions about enrollment, attendance, records, health or counseling.",
    division: "operations",
    managedBy: null,
    vendorCategories: [],
  },
] as const;

export type Division = (typeof DIVISIONS)[number];
export type DivisionKey = Division["key"];

export type VendorCategory = (typeof VENDOR_CATEGORIES)[number];
export type VendorCategoryKey = VendorCategory["key"];

export type ServiceCategoryKey = (typeof SERVICE_CATEGORIES)[number]["key"];

export interface ServiceCategory {
  key: ServiceCategoryKey;
  name: string;
  description: string;
  division: DivisionKey;
  /** The Kohost service that may take this work on, or null when none does. */
  managedBy: "facilities-concierge" | null;
  /** The kinds of business that do this work, to suggest Vendors from. */
  vendorCategories: readonly VendorCategoryKey[];
}

const ALL_SERVICE_CATEGORIES: readonly ServiceCategory[] = SERVICE_CATEGORIES;

export const DIVISION_KEYS: readonly DivisionKey[] = DIVISIONS.map(
  (division) => division.key,
);

export const VENDOR_CATEGORY_KEYS: readonly VendorCategoryKey[] =
  VENDOR_CATEGORIES.map((category) => category.key);

export const SERVICE_CATEGORY_KEYS: readonly ServiceCategoryKey[] =
  ALL_SERVICE_CATEGORIES.map((category) => category.key);

const VENDOR_CATEGORIES_BY_KEY = new Map<string, VendorCategory>(
  VENDOR_CATEGORIES.map((category) => [category.key, category]),
);

const SERVICE_CATEGORIES_BY_KEY = new Map<string, ServiceCategory>(
  ALL_SERVICE_CATEGORIES.map((category) => [category.key, category]),
);

export const isVendorCategoryKey = (
  value: unknown,
): value is VendorCategoryKey =>
  typeof value === "string" && VENDOR_CATEGORIES_BY_KEY.has(value);

export const getVendorCategory = (key: VendorCategoryKey): VendorCategory =>
  VENDOR_CATEGORIES_BY_KEY.get(key)!;

export const isServiceCategoryKey = (
  value: unknown,
): value is ServiceCategoryKey =>
  typeof value === "string" && SERVICE_CATEGORIES_BY_KEY.has(value);

export const getServiceCategory = (key: ServiceCategoryKey): ServiceCategory =>
  SERVICE_CATEGORIES_BY_KEY.get(key)!;

export const suggestedVendorCategories = (
  key: ServiceCategoryKey,
): VendorCategory[] =>
  getServiceCategory(key).vendorCategories.map(getVendorCategory);

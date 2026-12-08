import type { ExpenseGroup } from "@/generated/prisma/enums";

export type ReferenceCategory = {
  name: string;
  slug: string;
  group: ExpenseGroup;
  sortOrder: number;
  subcategories: Array<{ name: string; slug: string }>;
};

export const REFERENCE_CATEGORIES: ReferenceCategory[] = [
  {
    name: "Fuel",
    slug: "fuel",
    group: "FUEL",
    sortOrder: 10,
    subcategories: [
      { name: "Petrol", slug: "petrol" },
      { name: "Octane", slug: "octane" },
      { name: "Diesel", slug: "diesel" },
      { name: "CNG", slug: "cng" },
      { name: "LPG", slug: "lpg" },
      { name: "Electric charging", slug: "electric-charging" },
    ],
  },
  {
    name: "Maintenance",
    slug: "maintenance",
    group: "MAINTENANCE",
    sortOrder: 20,
    subcategories: [
      { name: "Engine oil", slug: "engine-oil" },
      { name: "Oil filter", slug: "oil-filter" },
      { name: "Air filter", slug: "air-filter" },
      { name: "Full service", slug: "full-service" },
      { name: "Brake service", slug: "brake-service" },
      { name: "Tire rotation", slug: "tire-rotation" },
      { name: "Inspection", slug: "inspection" },
    ],
  },
  {
    name: "Parts",
    slug: "parts",
    group: "PARTS",
    sortOrder: 30,
    subcategories: [
      { name: "Tires", slug: "tires" },
      { name: "Battery", slug: "battery" },
      { name: "Brake pads", slug: "brake-pads" },
      { name: "Filters", slug: "filters" },
      { name: "Spark plugs", slug: "spark-plugs" },
      { name: "Chain & sprocket", slug: "chain-sprocket" },
      { name: "Wipers", slug: "wipers" },
      { name: "Bulbs", slug: "bulbs" },
    ],
  },
  {
    name: "Repairs",
    slug: "repairs",
    group: "REPAIRS",
    sortOrder: 40,
    subcategories: [
      { name: "Puncture repair", slug: "puncture-repair" },
      { name: "Engine repair", slug: "engine-repair" },
      { name: "Transmission repair", slug: "transmission-repair" },
      { name: "Suspension", slug: "suspension" },
      { name: "Electrical", slug: "electrical" },
      { name: "Bodywork", slug: "bodywork" },
      { name: "AC repair", slug: "ac-repair" },
    ],
  },
  {
    name: "Running costs",
    slug: "running-costs",
    group: "RUNNING_COSTS",
    sortOrder: 50,
    subcategories: [
      { name: "Insurance", slug: "insurance" },
      { name: "Registration", slug: "registration" },
      { name: "Road tax", slug: "road-tax" },
      { name: "Parking", slug: "parking" },
      { name: "Toll", slug: "toll" },
      { name: "Washing", slug: "washing" },
      { name: "Fines", slug: "fines" },
    ],
  },
  {
    name: "Other",
    slug: "other",
    group: "OTHER",
    sortOrder: 60,
    subcategories: [
      { name: "Accessories", slug: "accessories" },
      { name: "Other", slug: "other" },
    ],
  },
];

export const REFERENCE_COMPONENTS = [
  "Engine oil",
  "Oil filter",
  "Air filter",
  "Cabin filter",
  "Tires",
  "Battery",
  "Brake pads",
  "Brake discs",
  "Spark plugs",
  "Chain & sprocket",
  "Wiper blades",
  "Coolant",
  "Suspension",
  "Clutch",
];

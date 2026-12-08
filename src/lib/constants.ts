export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/vehicles", label: "My Vehicles", icon: "Car" },
  { href: "/expenses", label: "All Expenses", icon: "ReceiptText" },
  { href: "/fuel", label: "Fuel & Mileage", icon: "Fuel" },
  { href: "/maintenance", label: "Maintenance", icon: "Wrench" },
  { href: "/reminders", label: "Reminders", icon: "BellRing" },
  { href: "/reports", label: "Reports & Analytics", icon: "ChartNoAxesColumnIncreasing" },
  { href: "/settings", label: "Settings", icon: "Settings" },
  { href: "/about", label: "About", icon: "Info" },
] as const;

export const VEHICLE_CATEGORY_LABELS: Record<string, string> = {
  CAR: "Car",
  MOTORCYCLE: "Motorcycle",
  SCOOTER: "Scooter",
  PICKUP: "Pickup",
  VAN: "Van",
  OTHER: "Other",
};

export const BODY_STYLE_LABELS: Record<string, string> = {
  SEDAN: "Sedan",
  HATCHBACK: "Hatchback",
  SUV: "SUV",
  CROSSOVER: "Crossover",
  COUPE: "Coupe",
  CONVERTIBLE: "Convertible",
  WAGON: "Wagon",
  MPV: "MPV",
  OTHER: "Other",
};

export const FUEL_TYPE_LABELS: Record<string, string> = {
  PETROL: "Petrol",
  OCTANE: "Octane",
  DIESEL: "Diesel",
  CNG: "CNG",
  LPG: "LPG",
  ELECTRIC: "Electric",
  HYBRID: "Hybrid",
  OTHER: "Other",
};

export const TRANSMISSION_LABELS: Record<string, string> = {
  MANUAL: "Manual",
  AUTOMATIC: "Automatic",
  CVT: "CVT",
  DCT: "DCT",
  AMT: "AMT",
  OTHER: "Other",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  CARD: "Card",
  BKASH: "bKash",
  NAGAD: "Nagad",
  BANK_TRANSFER: "Bank transfer",
  MOBILE_WALLET: "Mobile wallet",
  OTHER: "Other",
};

export const FILL_TYPE_LABELS: Record<string, string> = {
  FULL: "Full tank",
  PARTIAL: "Partial fill",
  UNKNOWN: "Unknown",
};

export const MAINTENANCE_TYPE_LABELS: Record<string, string> = {
  ROUTINE_SERVICE: "Routine service",
  OIL_CHANGE: "Oil change",
  TIRE_ROTATION: "Tire rotation",
  TIRE_REPLACEMENT: "Tire replacement",
  BATTERY_REPLACEMENT: "Battery replacement",
  BRAKE_SERVICE: "Brake service",
  ENGINE_REPAIR: "Engine repair",
  TRANSMISSION_REPAIR: "Transmission repair",
  INSPECTION: "Inspection",
  OTHER: "Other",
};

export const EXPENSE_GROUP_LABELS: Record<string, string> = {
  FUEL: "Fuel",
  MAINTENANCE: "Maintenance",
  PARTS: "Parts",
  REPAIRS: "Repairs",
  RUNNING_COSTS: "Running costs",
  OTHER: "Other",
};

export const EXPENSE_GROUP_COLORS: Record<string, string> = {
  FUEL: "#0B3D45",
  MAINTENANCE: "#8DC8F0",
  PARTS: "#B79CED",
  REPAIRS: "#F6B77A",
  RUNNING_COSTS: "#5FC48A",
  OTHER: "#B9C7D1",
};

export const DASHBOARD_RANGE_LABELS: Record<string, string> = {
  THIS_MONTH: "This month",
  LAST_MONTH: "Last month",
  LAST_3_MONTHS: "Last 3 months",
  LAST_6_MONTHS: "Last 6 months",
  THIS_YEAR: "This year",
  LAST_YEAR: "Last year",
  ALL_TIME: "All time",
};

export const SORT_OPTIONS = [
  { value: "date_desc", label: "Newest first" },
  { value: "date_asc", label: "Oldest first" },
  { value: "amount_desc", label: "Highest amount" },
  { value: "amount_asc", label: "Lowest amount" },
  { value: "vehicle_asc", label: "Vehicle A–Z" },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

export const PAGE_SIZE_OPTIONS = [20, 50, 100];

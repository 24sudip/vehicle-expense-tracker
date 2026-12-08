import "dotenv/config";
import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { REFERENCE_CATEGORIES, REFERENCE_COMPONENTS } from "../src/lib/reference-data";
import { addDays, startOfMonth, subMonths } from "date-fns";

const dbFile = path.resolve(
  process.cwd(),
  (process.env.DATABASE_URL ?? "file:./data/app.db").replace(/^file:/, ""),
);

const adapter = new PrismaBetterSqlite3({ url: `file:${dbFile}`, timeout: 5000 });
const prisma = new PrismaClient({ adapter });

const today = new Date();
const start = startOfMonth(subMonths(today, 9));

function dateOnly(value: Date) {
  return new Date(
    Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()),
  );
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function seedReference() {
  for (const category of REFERENCE_CATEGORIES) {
    const created = await prisma.expenseCategory.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        group: category.group,
        isSystem: true,
        sortOrder: category.sortOrder,
      },
      create: {
        name: category.name,
        slug: category.slug,
        group: category.group,
        isSystem: true,
        sortOrder: category.sortOrder,
      },
    });

    for (const [index, sub] of category.subcategories.entries()) {
      await prisma.expenseSubcategory.upsert({
        where: {
          categoryId_slug: { categoryId: created.id, slug: sub.slug },
        },
        update: { name: sub.name, isSystem: true, sortOrder: index * 10 },
        create: {
          categoryId: created.id,
          name: sub.name,
          slug: sub.slug,
          isSystem: true,
          sortOrder: index * 10,
        },
      });
    }
  }

  for (const [index, name] of REFERENCE_COMPONENTS.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await prisma.component.upsert({
      where: { slug },
      update: { name, isSystem: true, sortOrder: index * 10 },
      create: { name, slug, isSystem: true, sortOrder: index * 10 },
    });
  }

  await prisma.appSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ownerName: "Rafi", baseCurrency: "BDT" },
  });
}

type FuelProfile = {
  fuelType: "PETROL" | "OCTANE";
  fuelSubSlug: string;
  unitPrice: number;
  tank: number;
  fillEveryDays: number;
};

type DemoVehicle = {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  variant: string;
  category: "CAR" | "MOTORCYCLE" | "SCOOTER";
  bodyStyle: "SEDAN" | "SUV" | null;
  modelYear: number;
  registrationNumber: string;
  currentOdometerKm: number;
  dailyKm: number;
  fuel: FuelProfile;
  color: string;
  engineCapacityCc: number;
  transmission: "MANUAL" | "AUTOMATIC" | "CVT";
  insuranceOffsetDays: number;
  registrationOffsetDays: number;
  seed: number;
  health: "good" | "due" | "overdue";
};

const VEHICLES: DemoVehicle[] = [
  {
    id: "demo-veh-corolla",
    name: "Corolla GLi",
    manufacturer: "Toyota",
    model: "Corolla",
    variant: "GLi 1.6",
    category: "CAR",
    bodyStyle: "SEDAN",
    modelYear: 2020,
    registrationNumber: "DHAKA METRO GA 11-2345",
    currentOdometerKm: 42800,
    dailyKm: 38,
    fuel: {
      fuelType: "OCTANE",
      fuelSubSlug: "octane",
      unitPrice: 131,
      tank: 50,
      fillEveryDays: 9,
    },
    color: "Pearl White",
    engineCapacityCc: 1598,
    transmission: "CVT",
    insuranceOffsetDays: 20,
    registrationOffsetDays: 210,
    seed: 101,
    health: "due",
  },
  {
    id: "demo-veh-rush",
    name: "Rush G",
    manufacturer: "Toyota",
    model: "Rush",
    variant: "G 1.5",
    category: "CAR",
    bodyStyle: "SUV",
    modelYear: 2021,
    registrationNumber: "DHAKA METRO KA 42-7788",
    currentOdometerKm: 36500,
    dailyKm: 44,
    fuel: {
      fuelType: "PETROL",
      fuelSubSlug: "petrol",
      unitPrice: 127,
      tank: 45,
      fillEveryDays: 8,
    },
    color: "Attitude Black",
    engineCapacityCc: 1496,
    transmission: "AUTOMATIC",
    insuranceOffsetDays: 8,
    registrationOffsetDays: 45,
    seed: 202,
    health: "due",
  },
  {
    id: "demo-veh-fzs",
    name: "FZ-S FI",
    manufacturer: "Yamaha",
    model: "FZ-S FI",
    variant: "V3",
    category: "MOTORCYCLE",
    bodyStyle: null,
    modelYear: 2022,
    registrationNumber: "DHAKA METRO HA 63-1120",
    currentOdometerKm: 18300,
    dailyKm: 24,
    fuel: {
      fuelType: "PETROL",
      fuelSubSlug: "petrol",
      unitPrice: 127,
      tank: 13,
      fillEveryDays: 10,
    },
    color: "Matte Black",
    engineCapacityCc: 149,
    transmission: "MANUAL",
    insuranceOffsetDays: -5,
    registrationOffsetDays: 150,
    seed: 303,
    health: "overdue",
  },
  {
    id: "demo-veh-activa",
    name: "Activa 6G",
    manufacturer: "Honda",
    model: "Activa 6G",
    variant: "Standard",
    category: "SCOOTER",
    bodyStyle: null,
    modelYear: 2023,
    registrationNumber: "DHAKA METRO LA 74-5566",
    currentOdometerKm: 9750,
    dailyKm: 17,
    fuel: {
      fuelType: "PETROL",
      fuelSubSlug: "petrol",
      unitPrice: 127,
      tank: 6,
      fillEveryDays: 12,
    },
    color: "Rebel Red",
    engineCapacityCc: 109,
    transmission: "AUTOMATIC",
    insuranceOffsetDays: 95,
    registrationOffsetDays: 310,
    seed: 404,
    health: "good",
  },
];

async function getCategory(slug: string) {
  const category = await prisma.expenseCategory.findUniqueOrThrow({
    where: { slug },
    include: { subcategories: true },
  });
  return category;
}

function pad(value: number) {
  return String(value).padStart(3, "0");
}

async function seedDemoVehicle(vehicle: DemoVehicle) {
  const random = mulberry32(vehicle.seed);
  const fuelCategory = await getCategory("fuel");
  const fuelSub = fuelCategory.subcategories.find(
    (item) => item.slug === vehicle.fuel.fuelSubSlug,
  );
  const maintenanceCategory = await getCategory("maintenance");
  const partsCategory = await getCategory("parts");
  const repairsCategory = await getCategory("repairs");
  const runningCategory = await getCategory("running-costs");
  const otherCategory = await getCategory("other");

  const insuranceSub = runningCategory.subcategories.find(
    (s) => s.slug === "insurance",
  );
  const registrationSub = runningCategory.subcategories.find(
    (s) => s.slug === "registration",
  );
  const washingSub = runningCategory.subcategories.find(
    (s) => s.slug === "washing",
  );
  const parkingSub = runningCategory.subcategories.find(
    (s) => s.slug === "parking",
  );

  await prisma.vehicle.create({
    data: {
      id: vehicle.id,
      name: vehicle.name,
      manufacturer: vehicle.manufacturer,
      model: vehicle.model,
      variant: vehicle.variant,
      category: vehicle.category,
      bodyStyle: vehicle.bodyStyle,
      modelYear: vehicle.modelYear,
      registrationNumber: vehicle.registrationNumber,
      registrationDate: dateOnly(subMonths(today, 40)),
      purchaseDate: dateOnly(subMonths(today, 42)),
      purchasePriceMinor:
        BigInt(
          vehicle.category === "CAR"
            ? vehicle.bodyStyle === "SUV"
              ? 3_450_000
              : 2_950_000
            : vehicle.category === "MOTORCYCLE"
              ? 285_000
              : 185_000,
        ) * 100n,
      purchaseOdometerKm:
        vehicle.currentOdometerKm - vehicle.dailyKm * 280,
      currentOdometerKm: vehicle.currentOdometerKm,
      fuelType: vehicle.fuel.fuelType,
      engineCapacityCc: vehicle.engineCapacityCc,
      transmission: vehicle.transmission,
      color: vehicle.color,
      insuranceExpiryDate: dateOnly(addDays(today, vehicle.insuranceOffsetDays)),
      registrationExpiryDate: dateOnly(
        addDays(today, vehicle.registrationOffsetDays),
      ),
      isDemo: true,
      notes: "Demo vehicle. Clear demo data from Settings at any time.",
    },
  });

  const daysBack = 275;
  let odometer = vehicle.currentOdometerKm - vehicle.dailyKm * daysBack;
  let day = new Date(start);
  let index = 0;

  // Fuel history
  while (day <= today) {
    const fillDate = dateOnly(day);
    const quantity = Number(
      (vehicle.fuel.tank * (0.62 + random() * 0.3)).toFixed(1),
    );
    const amount = BigInt(Math.round(quantity * vehicle.fuel.unitPrice * 100));
    const fillType = index % 7 === 6 ? "PARTIAL" : "FULL";
    const station =
      ["Padma Oil", "Meghna Petrol", "Shell Mirpur", "Jalalabad Filling Station"][
        index % 4
      ];

    await prisma.expense.create({
      data: {
        id: `demo-exp-${vehicle.id}-fuel-${pad(index)}`,
        vehicleId: vehicle.id,
        categoryId: fuelCategory.id,
        subcategoryId: fuelSub?.id ?? null,
        occurredOn: fillDate,
        amountMinor: amount,
        currency: "BDT",
        description: `${vehicle.fuel.fuelType === "OCTANE" ? "Octane" : "Petrol"} fill-up`,
        odometerKm: odometer,
        quantity,
        unitPriceMinor: BigInt(vehicle.fuel.unitPrice * 100),
        vendor: station,
        paymentMethod: index % 3 === 0 ? "CASH" : "BKASH",
        fuelRecord: {
          create: {
            fuelType: vehicle.fuel.fuelType,
            quantity,
            unit: "LITRE",
            unitPriceMinor: BigInt(vehicle.fuel.unitPrice * 100),
            fillType,
          },
        },
      },
    });

    odometer += vehicle.dailyKm * vehicle.fuel.fillEveryDays;
    day = addDays(day, vehicle.fuel.fillEveryDays);
    index += 1;
  }

  // Recompute the final odometer from the actual generated history.
  const finalOdometer = odometer;

  const serviceEvents = [
    {
      offsetDays: -215,
      type: "OIL_CHANGE" as const,
      sub: "engine-oil",
      serviceType: "OIL_CHANGE" as const,
      amount: vehicle.category === "CAR" ? 4600 : 1050,
      vendor: "Toyota Service Center",
      description: "Engine oil and filter change",
      parts: "Engine oil, oil filter",
      component: "Engine oil",
    },
    {
      offsetDays: -150,
      type: "ROUTINE_SERVICE" as const,
      sub: "full-service",
      serviceType: "ROUTINE_SERVICE" as const,
      amount: vehicle.category === "CAR" ? 7200 : 1650,
      vendor: "Auto Care Workshop",
      description: "Scheduled full service",
      parts: "Air filter, spark plugs",
      component: "Air filter",
    },
    {
      offsetDays: -95,
      type: "BRAKE_SERVICE" as const,
      sub: "brake-service",
      serviceType: "BRAKE_SERVICE" as const,
      amount: vehicle.category === "CAR" ? 5400 : 900,
      vendor: "Brake Point",
      description: "Brake inspection and pad cleaning",
      parts: "Brake pads",
      component: "Brake pads",
    },
    {
      offsetDays: -38,
      type: "OIL_CHANGE" as const,
      sub: "oil-filter",
      serviceType: "OIL_CHANGE" as const,
      amount: vehicle.category === "CAR" ? 4200 : 950,
      vendor: "Auto Care Workshop",
      description: "Oil and filter change",
      parts: "Engine oil, oil filter",
      component: "Oil filter",
    },
  ];

  for (const [serviceIndex, event] of serviceEvents.entries()) {
    const serviceDate = dateOnly(addDays(today, event.offsetDays));
    const serviceOdometer = Math.max(
      odometer - vehicle.dailyKm * Math.abs(event.offsetDays),
      0,
    );
    const serviceSub = maintenanceCategory.subcategories.find(
      (s) => s.slug === event.sub,
    );
    const created = await prisma.expense.create({
      data: {
        id: `demo-exp-${vehicle.id}-svc-${pad(serviceIndex)}`,
        vehicleId: vehicle.id,
        categoryId: maintenanceCategory.id,
        subcategoryId: serviceSub?.id ?? null,
        occurredOn: serviceDate,
        amountMinor: BigInt(event.amount * 100),
        currency: "BDT",
        description: event.description,
        odometerKm: serviceOdometer,
        vendor: event.vendor,
        paymentMethod: "CARD",
        maintenanceRecord: {
          create: {
            serviceType: event.serviceType,
            technician: "Demo technician",
            partsReplaced: event.parts,
            warrantyUntil: dateOnly(addDays(serviceDate, 90)),
            nextServiceDate: dateOnly(addDays(serviceDate, 150)),
            nextServiceOdometerKm: serviceOdometer + 5000,
          },
        },
      },
      include: { maintenanceRecord: true },
    });

    if (event.component) {
      const component = await prisma.component.findFirstOrThrow({
        where: { name: event.component },
      });
      await prisma.componentReplacement.create({
        data: {
          id: `demo-comp-${vehicle.id}-${pad(serviceIndex)}`,
          vehicleId: vehicle.id,
          componentId: component.id,
          maintenanceRecordId: created.maintenanceRecord?.id ?? null,
          replacedOn: serviceDate,
          odometerKm: serviceOdometer,
          brand: "Genuine",
          notes: "Installed during scheduled service",
        },
      });
    }
  }

  // Battery replacement as a separately purchased part.
  const batteryExpense = await prisma.expense.create({
    data: {
      id: `demo-exp-${vehicle.id}-part-battery`,
      vehicleId: vehicle.id,
      categoryId: partsCategory.id,
      subcategoryId:
        partsCategory.subcategories.find((s) => s.slug === "battery")?.id ??
        null,
      occurredOn: dateOnly(addDays(today, -130)),
      amountMinor: BigInt((vehicle.category === "CAR" ? 9200 : 2600) * 100),
      currency: "BDT",
      description: "Battery replacement",
      odometerKm: Math.max(odometer - vehicle.dailyKm * 130, 0),
      vendor: "Battery House",
      paymentMethod: "CASH",
    },
  });
  const batteryComponent = await prisma.component.findFirstOrThrow({
    where: { name: "Battery" },
  });
  await prisma.componentReplacement.create({
    data: {
      id: `demo-comp-${vehicle.id}-battery`,
      vehicleId: vehicle.id,
      componentId: batteryComponent.id,
      expenseId: batteryExpense.id,
      replacedOn: dateOnly(addDays(today, -130)),
      odometerKm: Math.max(odometer - vehicle.dailyKm * 130, 0),
      brand: "Volta",
      modelSpec: "Maintenance-free",
      warrantyExpiresOn: dateOnly(addDays(today, 235)),
      expectedIntervalMonths: 24,
    },
  });

  // Tires replacement linked to a separate expense.
  if (vehicle.category === "CAR") {
    const tireExpense = await prisma.expense.create({
      data: {
        id: `demo-exp-${vehicle.id}-part-tires`,
        vehicleId: vehicle.id,
        categoryId: partsCategory.id,
        subcategoryId:
          partsCategory.subcategories.find((s) => s.slug === "tires")?.id ??
          null,
        occurredOn: dateOnly(addDays(today, -190)),
        amountMinor: BigInt(28_500 * 100),
        currency: "BDT",
        description: "Set of four tires",
        odometerKm: Math.max(odometer - vehicle.dailyKm * 190, 0),
        vendor: "Tire Zone",
        paymentMethod: "CARD",
      },
    });
    const tireComponent = await prisma.component.findFirstOrThrow({
      where: { name: "Tires" },
    });
    await prisma.componentReplacement.create({
      data: {
        id: `demo-comp-${vehicle.id}-tires`,
        vehicleId: vehicle.id,
        componentId: tireComponent.id,
        expenseId: tireExpense.id,
        replacedOn: dateOnly(addDays(today, -190)),
        odometerKm: Math.max(odometer - vehicle.dailyKm * 190, 0),
        brand: "Bridgestone",
        expectedIntervalKm: 45000,
        expectedIntervalMonths: 48,
      },
    });
  }

  // Running costs
  const runningEvents = [
    {
      id: "insurance",
      offsetDays: -310,
      amount: vehicle.category === "CAR" ? 18_500 : 4_200,
      sub: insuranceSub,
      description: "Annual insurance premium",
      vendor: "Green Delta Insurance",
    },
    {
      id: "registration",
      offsetDays: -250,
      amount: vehicle.category === "CAR" ? 6_500 : 1_800,
      sub: registrationSub,
      description: "Registration renewal",
      vendor: "BRTA",
    },
    {
      id: "wash",
      offsetDays: -22,
      amount: vehicle.category === "CAR" ? 600 : 200,
      sub: washingSub,
      description: "Wash and interior cleaning",
      vendor: "Sparkle Car Wash",
    },
    {
      id: "parking",
      offsetDays: -12,
      amount: 1_500,
      sub: parkingSub,
      description: "Monthly parking",
      vendor: "City Parking",
    },
  ];

  for (const event of runningEvents) {
    await prisma.expense.create({
      data: {
        id: `demo-exp-${vehicle.id}-run-${event.id}`,
        vehicleId: vehicle.id,
        categoryId: runningCategory.id,
        subcategoryId: event.sub?.id ?? null,
        occurredOn: dateOnly(addDays(today, event.offsetDays)),
        amountMinor: BigInt(event.amount * 100),
        currency: "BDT",
        description: event.description,
        vendor: event.vendor,
        paymentMethod: "CASH",
      },
    });
  }

  // Repair history
  const repairSub = repairsCategory.subcategories.find(
    (s) =>
      s.slug ===
      (vehicle.category === "CAR" ? "ac-repair" : "puncture-repair"),
  );
  await prisma.expense.create({
    data: {
      id: `demo-exp-${vehicle.id}-repair`,
      vehicleId: vehicle.id,
      categoryId: repairsCategory.id,
      subcategoryId: repairSub?.id ?? null,
      occurredOn: dateOnly(addDays(today, -70)),
      amountMinor: BigInt((vehicle.category === "CAR" ? 4_800 : 350) * 100),
      currency: "BDT",
      description:
        vehicle.category === "CAR" ? "AC servicing" : "Puncture repair",
      odometerKm: Math.max(odometer - vehicle.dailyKm * 70, 0),
      vendor: vehicle.category === "CAR" ? "Cool Point" : "Roadside puncture shop",
      paymentMethod: "CASH",
    },
  });

  // A small accessory expense.
  await prisma.expense.create({
    data: {
      id: `demo-exp-${vehicle.id}-acc`,
      vehicleId: vehicle.id,
      categoryId: otherCategory.id,
      subcategoryId:
        otherCategory.subcategories.find((s) => s.slug === "accessories")?.id ??
        null,
      occurredOn: dateOnly(addDays(today, -160)),
      amountMinor: BigInt((vehicle.category === "CAR" ? 2_400 : 850) * 100),
      currency: "BDT",
      description: "Floor mats and phone mount",
      vendor: "Accessories Gallery",
      paymentMethod: "BKASH",
    },
  });

  // Maintenance schedules
  const schedules = [
    {
      name: "Engine oil & filter",
      serviceType: "OIL_CHANGE" as const,
      intervalKm: 5000,
      intervalMonths: 6,
      lastDaysAgo: 38,
      lastKm: odometer - vehicle.dailyKm * 38,
      dueDays: 142,
      dueKm: odometer + 3200,
    },
    {
      name: "Tire rotation",
      serviceType: "TIRE_ROTATION" as const,
      intervalKm: 8000,
      intervalMonths: 6,
      lastDaysAgo: 188,
      lastKm: odometer - vehicle.dailyKm * 188,
      dueDays: vehicle.health === "overdue" ? -12 : -4,
      dueKm: odometer + 2200,
    },
    {
      name: "Annual inspection",
      serviceType: "INSPECTION" as const,
      intervalKm: 10000,
      intervalMonths: 12,
      lastDaysAgo: 240,
      lastKm: odometer - vehicle.dailyKm * 240,
      dueDays: 120,
      dueKm: odometer + 5200,
    },
  ];

  for (const [scheduleIndex, schedule] of schedules.entries()) {
    await prisma.maintenanceSchedule.create({
      data: {
        id: `demo-sch-${vehicle.id}-${pad(scheduleIndex)}`,
        vehicleId: vehicle.id,
        name: schedule.name,
        serviceType: schedule.serviceType,
        intervalKm: schedule.intervalKm,
        intervalMonths: schedule.intervalMonths,
        lastServiceDate: dateOnly(addDays(today, -schedule.lastDaysAgo)),
        lastServiceOdometerKm: Math.max(schedule.lastKm, 0),
        nextDueDate: dateOnly(addDays(today, schedule.dueDays)),
        nextDueOdometerKm: schedule.dueKm,
        isActive: true,
        notes: "Demo schedule generated for the dashboard.",
      },
    });
  }

  await prisma.vehicle.update({
    where: { id: vehicle.id },
    data: { currentOdometerKm: Math.round(finalOdometer) },
  });

  // The demo "current" odometer is ahead of the last fill-up, so record it as
  // a manual reading. Recalculating the odometer after a delete then keeps the
  // known current value instead of dropping back to the last expense.
  await prisma.odometerEntry.upsert({
    where: { id: `demo-odo-${vehicle.id}-current` },
    update: {
      readingKm: Math.round(finalOdometer),
      recordedOn: dateOnly(today),
    },
    create: {
      id: `demo-odo-${vehicle.id}-current`,
      vehicleId: vehicle.id,
      recordedOn: dateOnly(today),
      readingKm: Math.round(finalOdometer),
      kind: "MANUAL",
      note: "Current odometer reading recorded with the demo data.",
    },
  });
}

async function main() {
  await seedReference();

  const demoCount = await prisma.vehicle.count({ where: { isDemo: true } });
  if (demoCount > 0) {
    console.log("Demo data already present; skipping demo seed.");
    return;
  }

  const realCount = await prisma.vehicle.count({ where: { isDemo: false } });
  if (realCount > 0 && process.env.FORCE_DEMO_SEED !== "1") {
    console.log(
      "Real vehicles exist; refusing to add demo data (set FORCE_DEMO_SEED=1 to override).",
    );
    return;
  }

  for (const vehicle of VEHICLES) {
    await seedDemoVehicle(vehicle);
    console.log(`Seeded demo vehicle: ${vehicle.name}`);
  }

  await prisma.appSettings.update({
    where: { id: 1 },
    data: { demoSeededAt: new Date() },
  });
  console.log("Demo data seeded successfully.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

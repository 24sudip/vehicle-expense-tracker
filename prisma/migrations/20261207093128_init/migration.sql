-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "variant" TEXT,
    "category" TEXT NOT NULL,
    "bodyStyle" TEXT,
    "modelYear" INTEGER,
    "registrationNumber" TEXT,
    "registrationDate" DATETIME,
    "purchaseDate" DATETIME,
    "purchasePriceMinor" BIGINT,
    "purchaseOdometerKm" REAL,
    "currentOdometerKm" REAL NOT NULL DEFAULT 0,
    "odometerUnit" TEXT NOT NULL DEFAULT 'KM',
    "fuelType" TEXT NOT NULL,
    "engineCapacityCc" INTEGER,
    "batteryCapacityKwh" REAL,
    "transmission" TEXT,
    "color" TEXT,
    "vin" TEXT,
    "engineNumber" TEXT,
    "insuranceExpiryDate" DATETIME,
    "registrationExpiryDate" DATETIME,
    "photoPath" TEXT,
    "notes" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" DATETIME,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ExpenseCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ExpenseSubcategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExpenseSubcategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "subcategoryId" TEXT,
    "occurredOn" DATETIME NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "description" TEXT,
    "odometerKm" REAL,
    "quantity" REAL,
    "unitPriceMinor" BIGINT,
    "vendor" TEXT,
    "paymentMethod" TEXT,
    "notes" TEXT,
    "tags" TEXT,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Expense_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Expense_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "ExpenseSubcategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FuelRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "expenseId" TEXT NOT NULL,
    "fuelType" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'LITRE',
    "unitPriceMinor" BIGINT,
    "fillType" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FuelRecord_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaintenanceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "expenseId" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "technician" TEXT,
    "partsReplaced" TEXT,
    "warrantyUntil" DATETIME,
    "warrantyNotes" TEXT,
    "nextServiceDate" DATETIME,
    "nextServiceOdometerKm" REAL,
    "scheduleId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MaintenanceRecord_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MaintenanceRecord_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "MaintenanceSchedule" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaintenanceSchedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "intervalKm" INTEGER,
    "intervalMonths" INTEGER,
    "lastServiceDate" DATETIME,
    "lastServiceOdometerKm" REAL,
    "nextDueDate" DATETIME,
    "nextDueOdometerKm" REAL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MaintenanceSchedule_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Component" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ComponentReplacement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "componentId" TEXT NOT NULL,
    "expenseId" TEXT,
    "maintenanceRecordId" TEXT,
    "replacedOn" DATETIME NOT NULL,
    "odometerKm" REAL NOT NULL,
    "brand" TEXT,
    "modelSpec" TEXT,
    "warrantyExpiresOn" DATETIME,
    "expectedIntervalKm" INTEGER,
    "expectedIntervalMonths" INTEGER,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ComponentReplacement_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ComponentReplacement_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "Component" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ComponentReplacement_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ComponentReplacement_maintenanceRecordId_fkey" FOREIGN KEY ("maintenanceRecordId") REFERENCES "MaintenanceRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OdometerEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "recordedOn" DATETIME NOT NULL,
    "readingKm" REAL NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'MANUAL',
    "previousKm" REAL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OdometerEntry_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "expenseId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Attachment_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AppSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "ownerName" TEXT,
    "baseCurrency" TEXT NOT NULL DEFAULT 'BDT',
    "dateFormat" TEXT NOT NULL DEFAULT 'dd MMM yyyy',
    "distanceUnit" TEXT NOT NULL DEFAULT 'KM',
    "fuelEconomyUnit" TEXT NOT NULL DEFAULT 'KM_PER_LITRE',
    "defaultDashboardRange" TEXT NOT NULL DEFAULT 'LAST_6_MONTHS',
    "reminderLeadDays" INTEGER NOT NULL DEFAULT 14,
    "reminderLeadKm" INTEGER NOT NULL DEFAULT 500,
    "defaultVehicleId" TEXT,
    "demoSeededAt" DATETIME,
    "lastBackupAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AppSettings_defaultVehicleId_fkey" FOREIGN KEY ("defaultVehicleId") REFERENCES "Vehicle" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_registrationNumber_key" ON "Vehicle"("registrationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_vin_key" ON "Vehicle"("vin");

-- CreateIndex
CREATE INDEX "Vehicle_isArchived_idx" ON "Vehicle"("isArchived");

-- CreateIndex
CREATE INDEX "Vehicle_isDemo_idx" ON "Vehicle"("isDemo");

-- CreateIndex
CREATE INDEX "Vehicle_name_idx" ON "Vehicle"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_slug_key" ON "ExpenseCategory"("slug");

-- CreateIndex
CREATE INDEX "ExpenseCategory_group_idx" ON "ExpenseCategory"("group");

-- CreateIndex
CREATE INDEX "ExpenseCategory_isArchived_idx" ON "ExpenseCategory"("isArchived");

-- CreateIndex
CREATE INDEX "ExpenseSubcategory_categoryId_idx" ON "ExpenseSubcategory"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseSubcategory_categoryId_slug_key" ON "ExpenseSubcategory"("categoryId", "slug");

-- CreateIndex
CREATE INDEX "Expense_vehicleId_occurredOn_idx" ON "Expense"("vehicleId", "occurredOn");

-- CreateIndex
CREATE INDEX "Expense_categoryId_occurredOn_idx" ON "Expense"("categoryId", "occurredOn");

-- CreateIndex
CREATE INDEX "Expense_occurredOn_idx" ON "Expense"("occurredOn");

-- CreateIndex
CREATE INDEX "Expense_vehicleId_categoryId_occurredOn_idx" ON "Expense"("vehicleId", "categoryId", "occurredOn");

-- CreateIndex
CREATE UNIQUE INDEX "FuelRecord_expenseId_key" ON "FuelRecord"("expenseId");

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceRecord_expenseId_key" ON "MaintenanceRecord"("expenseId");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_scheduleId_idx" ON "MaintenanceRecord"("scheduleId");

-- CreateIndex
CREATE INDEX "MaintenanceSchedule_vehicleId_isActive_idx" ON "MaintenanceSchedule"("vehicleId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Component_slug_key" ON "Component"("slug");

-- CreateIndex
CREATE INDEX "ComponentReplacement_vehicleId_componentId_replacedOn_idx" ON "ComponentReplacement"("vehicleId", "componentId", "replacedOn");

-- CreateIndex
CREATE INDEX "ComponentReplacement_expenseId_idx" ON "ComponentReplacement"("expenseId");

-- CreateIndex
CREATE INDEX "ComponentReplacement_maintenanceRecordId_idx" ON "ComponentReplacement"("maintenanceRecordId");

-- CreateIndex
CREATE INDEX "OdometerEntry_vehicleId_recordedOn_idx" ON "OdometerEntry"("vehicleId", "recordedOn");

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_storageKey_key" ON "Attachment"("storageKey");

-- CreateIndex
CREATE INDEX "Attachment_expenseId_idx" ON "Attachment"("expenseId");

-- CreateIndex
CREATE INDEX "AppSettings_defaultVehicleId_idx" ON "AppSettings"("defaultVehicleId");

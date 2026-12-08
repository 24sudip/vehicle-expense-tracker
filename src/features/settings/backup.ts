import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import AdmZip from "adm-zip";
import Database from "better-sqlite3";
import { prisma } from "@/lib/db";
import {
  BACKUPS_DIR,
  DB_FILE,
  TMP_DIR,
  UPLOADS_DIR,
  ensureDataDirs,
} from "@/lib/env";

const BACKUP_VERSION = 1;

const REQUIRED_TABLES = [
  "Vehicle",
  "Expense",
  "ExpenseCategory",
  "FuelRecord",
  "MaintenanceRecord",
  "MaintenanceSchedule",
  "ComponentReplacement",
  "OdometerEntry",
  "Attachment",
  "AppSettings",
];

export type BackupSummary = {
  filename: string;
  sizeBytes: number;
  createdAt: string;
  counts: Record<string, number>;
};

function walkFiles(dir: string, base = dir): string[] {
  if (!fs.existsSync(dir)) return [];
  const result: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walkFiles(full, base));
    else if (entry.isFile()) result.push(full);
  }
  return result;
}

function tableCounts(db: Database.Database): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const table of REQUIRED_TABLES) {
    const row = db
      .prepare(`SELECT COUNT(*) AS count FROM "${table}"`)
      .get() as { count: number };
    counts[table] = row.count;
  }
  return counts;
}

function newTempPath(prefix: string, extension: string): string {
  ensureDataDirs();
  return path.join(TMP_DIR, `${prefix}-${crypto.randomUUID()}.${extension}`);
}

export async function createBackup(): Promise<BackupSummary> {
  ensureDataDirs();
  const snapshotPath = newTempPath("snapshot", "db");
  const db = new Database(DB_FILE, { readonly: true, fileMustExist: true });

  try {
    await db.backup(snapshotPath);
  } finally {
    db.close();
  }

  const snapshot = new Database(snapshotPath, { readonly: true });
  const counts = tableCounts(snapshot);
  const owner = snapshot
    .prepare(`SELECT ownerName FROM "AppSettings" WHERE id = 1`)
    .get() as { ownerName: string | null } | undefined;
  snapshot.close();

  const createdAt = new Date().toISOString();
  const manifest = {
    app: "vehicle-expense-tracker",
    formatVersion: BACKUP_VERSION,
    createdAt,
    ownerName: owner?.ownerName ?? null,
    counts,
    includesUploads: true,
  };

  const zip = new AdmZip();
  zip.addLocalFile(snapshotPath, "database", "app.db");
  zip.addFile("manifest.json", Buffer.from(JSON.stringify(manifest, null, 2)));

  for (const file of walkFiles(UPLOADS_DIR)) {
    const relative = path.relative(UPLOADS_DIR, file).split(path.sep).join("/");
    zip.addLocalFile(file, `uploads/${path.dirname(relative).replace(/\.$/, "")}`, path.basename(relative));
  }

  const stamp = createdAt.replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);
  const filename = `backup-${stamp}.zip`;
  const finalPath = path.join(BACKUPS_DIR, filename);
  zip.writeZip(finalPath);
  fs.rmSync(snapshotPath, { force: true });

  const stats = fs.statSync(finalPath);
  return {
    filename,
    sizeBytes: stats.size,
    createdAt,
    counts,
  };
}

export type RestoreResult = {
  safetyBackup: string;
  counts: Record<string, number>;
};

export async function restoreBackup(file: File): Promise<RestoreResult> {
  if (file.size <= 0 || file.size > 512 * 1024 * 1024) {
    throw new Error("Backup file must be between 1 byte and 512 MB.");
  }
  if (!file.name.toLowerCase().endsWith(".zip")) {
    throw new Error("Choose a .zip backup created by this app.");
  }

  ensureDataDirs();
  const zipPath = newTempPath("restore", "zip");
  const extractDir = path.join(TMP_DIR, `restore-${crypto.randomUUID()}`);

  try {
    fs.writeFileSync(zipPath, new Uint8Array(await file.arrayBuffer()));

    let zip: AdmZip;
    try {
      zip = new AdmZip(zipPath);
    } catch {
      throw new Error("That file is not a readable ZIP archive.");
    }

    const entries = zip.getEntries();
    const dbEntry = entries.find((entry) => entry.entryName === "database/app.db");
    const manifestEntry = entries.find((entry) => entry.entryName === "manifest.json");
    if (!dbEntry || !manifestEntry) {
      throw new Error("This ZIP is not a vehicle tracker backup (missing manifest or database).");
    }

    let manifest: {
      app?: string;
      formatVersion?: number;
      counts?: Record<string, number>;
    };
    try {
      manifest = JSON.parse(manifestEntry.getData().toString("utf8"));
    } catch {
      throw new Error("The backup manifest is not valid JSON.");
    }
    if (manifest.app !== "vehicle-expense-tracker") {
      throw new Error("This backup belongs to a different app.");
    }
    if (!manifest.formatVersion || manifest.formatVersion > BACKUP_VERSION) {
      throw new Error("This backup was created by a newer, unsupported version.");
    }

    fs.mkdirSync(extractDir, { recursive: true });
    zip.extractAllTo(extractDir, true);
    const extractedDb = path.join(extractDir, "database", "app.db");

    const source = new Database(extractedDb, { readonly: true });
    let integrity: string;
    let counts: Record<string, number>;
    try {
      integrity = source.pragma("integrity_check", { simple: true }) as string;
      if (integrity !== "ok") {
        throw new Error(`The backup database failed its integrity check (${integrity}).`);
      }
      const tables = source
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
        .all() as Array<{ name: string }>;
      const tableNames = new Set(tables.map((table) => table.name));
      for (const table of REQUIRED_TABLES) {
        if (!tableNames.has(table)) {
          throw new Error(`The backup database is missing the "${table}" table.`);
        }
      }
      counts = tableCounts(source);
    } finally {
      source.close();
    }

    // Validate manifest counts (when present) against the real database.
    if (manifest.counts) {
      for (const [table, expected] of Object.entries(manifest.counts)) {
        if (table in counts && Number(expected) !== counts[table]) {
          throw new Error("The backup manifest does not match the database contents.");
        }
      }
    }

    // Always create a safety backup before touching live data.
    const safety = await createBackup();

    // Release the app's SQLite handles, then clear any stale WAL/SHM files.
    // Writing a restored database over a live WAL would let old pages replay
    // on top of the new file, so this ordering matters.
    await prisma.$disconnect();
    for (const suffix of ["-wal", "-shm"]) {
      fs.rmSync(`${DB_FILE}${suffix}`, { force: true });
    }

    const sourceDb = new Database(extractedDb, { readonly: true });
    try {
      await sourceDb.backup(DB_FILE);
    } finally {
      sourceDb.close();
    }

    const live = new Database(DB_FILE);
    try {
      live.pragma("journal_mode = WAL");
      live.pragma("foreign_keys = ON");
      const now = Date.now();
      live
        .prepare(
          `UPDATE "AppSettings" SET lastBackupAt = ?, updatedAt = ? WHERE id = 1`,
        )
        .run(now, now);
    } finally {
      live.close();
    }

    // Replace uploads with the contents of the backup.
    for (const sub of ["vehicles", "receipts"]) {
      const dir = path.join(UPLOADS_DIR, sub);
      if (fs.existsSync(dir)) {
        for (const entry of fs.readdirSync(dir)) {
          fs.rmSync(path.join(dir, entry), { force: true, recursive: true });
        }
      } else {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    const extractedUploads = path.join(extractDir, "uploads");
    if (fs.existsSync(extractedUploads)) {
      for (const sub of ["vehicles", "receipts"]) {
        const sourceDir = path.join(extractedUploads, sub);
        const targetDir = path.join(UPLOADS_DIR, sub);
        if (!fs.existsSync(sourceDir)) continue;
        fs.mkdirSync(targetDir, { recursive: true });
        for (const entry of fs.readdirSync(sourceDir)) {
          const sourceFile = path.join(sourceDir, entry);
          if (!fs.statSync(sourceFile).isFile()) continue;
          if (!/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/i.test(entry)) continue;
          fs.copyFileSync(sourceFile, path.join(targetDir, entry));
        }
      }
    }

    return { safetyBackup: safety.filename, counts };
  } finally {
    fs.rmSync(zipPath, { force: true });
    fs.rmSync(extractDir, { recursive: true, force: true });
  }
}

export function listBackups(): Array<{ filename: string; sizeBytes: number; modifiedAt: string }> {
  ensureDataDirs();
  return fs
    .readdirSync(BACKUPS_DIR)
    .filter((name) => name.endsWith(".zip"))
    .map((name) => {
      const stats = fs.statSync(path.join(BACKUPS_DIR, name));
      return {
        filename: name,
        sizeBytes: stats.size,
        modifiedAt: stats.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
}

export function resolveBackupFile(filename: string): string | null {
  if (!/^backup-[0-9A-Za-z_-]+\.zip$/.test(filename)) return null;
  const resolved = path.resolve(BACKUPS_DIR, filename);
  if (!resolved.startsWith(path.resolve(BACKUPS_DIR) + path.sep)) return null;
  return fs.existsSync(resolved) ? resolved : null;
}

import "server-only";
import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();

export const DATA_DIR = path.resolve(
  projectRoot,
  process.env.DATA_DIR ?? "data",
);

export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const VEHICLE_UPLOADS_DIR = path.join(UPLOADS_DIR, "vehicles");
export const RECEIPT_UPLOADS_DIR = path.join(UPLOADS_DIR, "receipts");
export const BACKUPS_DIR = path.join(DATA_DIR, "backups");
export const TMP_DIR = path.join(DATA_DIR, "tmp");

/** Absolute path to the SQLite database file. */
export function resolveDatabaseFile(): string {
  const raw = process.env.DATABASE_URL ?? "file:./data/app.db";
  const withoutScheme = raw.replace(/^file:/, "");
  if (path.isAbsolute(withoutScheme)) return withoutScheme;
  return path.resolve(projectRoot, withoutScheme);
}

export const DB_FILE = resolveDatabaseFile();

let ensured = false;

export function ensureDataDirs(): void {
  if (ensured) return;
  for (const dir of [
    DATA_DIR,
    UPLOADS_DIR,
    VEHICLE_UPLOADS_DIR,
    RECEIPT_UPLOADS_DIR,
    BACKUPS_DIR,
    TMP_DIR,
    path.dirname(DB_FILE),
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  ensured = true;
}

export const APP_ROOT = projectRoot;

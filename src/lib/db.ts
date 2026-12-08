import "server-only";
import fs from "node:fs";
import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { DB_FILE, ensureDataDirs } from "./env";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  sqlitePrepared?: boolean;
};

function prepareDatabaseFile() {
  if (globalForPrisma.sqlitePrepared) return;
  ensureDataDirs();
  for (const suffix of ["-wal", "-shm"]) {
    // Stale WAL files from a previous crash are valid; leave them in place.
    void suffix;
  }
  if (fs.existsSync(DB_FILE)) {
    const raw = new Database(DB_FILE, { timeout: 5000 });
    raw.pragma("journal_mode = WAL");
    raw.pragma("synchronous = NORMAL");
    raw.close();
  }
  globalForPrisma.sqlitePrepared = true;
}

function createClient(): PrismaClient {
  prepareDatabaseFile();
  const adapter = new PrismaBetterSqlite3({
    url: `file:${DB_FILE}`,
    timeout: 5000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

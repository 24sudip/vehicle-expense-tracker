import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { RECEIPT_UPLOADS_DIR, VEHICLE_UPLOADS_DIR, ensureDataDirs } from "./env";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_RECEIPT_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  "application/pdf",
] as const;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export type StoredUpload = {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

function hasValidSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  if (mimeType === "application/pdf") {
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }
  return false;
}

export async function saveUpload(
  file: File,
  kind: "vehicle" | "receipt",
): Promise<StoredUpload> {
  ensureDataDirs();
  const allowed: readonly string[] =
    kind === "vehicle" ? ALLOWED_IMAGE_TYPES : ALLOWED_RECEIPT_TYPES;
  const maxSize = kind === "vehicle" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

  if (!allowed.includes(file.type)) {
    throw new Error(
      kind === "vehicle"
        ? "Vehicle photos must be JPEG, PNG or WebP."
        : "Receipts must be JPEG, PNG, WebP or PDF.",
    );
  }
  if (file.size <= 0 || file.size > maxSize) {
    throw new Error(
      `File is too large. Maximum size is ${kind === "vehicle" ? "5 MB" : "10 MB"}.`,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidSignature(bytes, file.type)) {
    throw new Error("The file content does not match its type.");
  }

  const extension = EXTENSIONS[file.type] ?? "bin";
  const name = `${crypto.randomUUID()}.${extension}`;
  const key = `${kind === "vehicle" ? "vehicles" : "receipts"}/${name}`;
  const dir = kind === "vehicle" ? VEHICLE_UPLOADS_DIR : RECEIPT_UPLOADS_DIR;
  const finalPath = path.join(dir, name);
  const tempPath = `${finalPath}.tmp`;

  await fs.promises.writeFile(tempPath, bytes, { flag: "wx" });
  await fs.promises.rename(tempPath, finalPath);

  return {
    storageKey: key,
    originalName: file.name.slice(0, 200) || name,
    mimeType: file.type,
    sizeBytes: file.size,
  };
}

export function resolveUploadPath(storageKey: string): string | null {
  if (!/^(vehicles|receipts)\/[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/i.test(storageKey)) {
    return null;
  }
  const base =
    storageKey.startsWith("vehicles/") ? VEHICLE_UPLOADS_DIR : RECEIPT_UPLOADS_DIR;
  const resolved = path.resolve(base, path.basename(storageKey));
  if (!resolved.startsWith(path.resolve(base) + path.sep)) return null;
  return resolved;
}

export async function deleteUpload(storageKey: string): Promise<void> {
  const resolved = resolveUploadPath(storageKey);
  if (!resolved) return;
  await fs.promises.rm(resolved, { force: true });
}

export async function readUpload(storageKey: string): Promise<Buffer | null> {
  const resolved = resolveUploadPath(storageKey);
  if (!resolved) return null;
  try {
    return await fs.promises.readFile(resolved);
  } catch {
    return null;
  }
}

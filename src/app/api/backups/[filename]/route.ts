import fs from "node:fs";
import { NextResponse } from "next/server";
import { resolveBackupFile } from "@/features/settings/backup";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const decoded = decodeURIComponent(filename);
  const filePath = resolveBackupFile(decoded);
  if (!filePath) {
    return new NextResponse("Backup not found", { status: 404 });
  }

  const stats = fs.statSync(filePath);
  const stream = fs.createReadStream(filePath);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("data", (chunk) =>
        controller.enqueue(
          typeof chunk === "string" ? Buffer.from(chunk) : new Uint8Array(chunk),
        ),
      );
      stream.on("end", () => controller.close());
      stream.on("error", (error) => controller.error(error));
    },
    cancel() {
      stream.destroy();
    },
  });

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Length": String(stats.size),
      "Content-Disposition": `attachment; filename="${decoded}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

function safeFilename(name: string): string {
  return name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "attachment";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const attachment = await prisma.attachment.findUnique({
    where: { id },
    select: {
      storageKey: true,
      originalName: true,
      mimeType: true,
    },
  });

  if (!attachment) {
    return new NextResponse("Not found", { status: 404 });
  }

  const buffer = await readUpload(attachment.storageKey);
  if (!buffer) {
    return new NextResponse("Attachment file is missing", { status: 404 });
  }

  const extension = attachment.storageKey.split(".").pop()?.toLowerCase() ?? "";
  const contentType =
    MIME_BY_EXTENSION[extension] ?? attachment.mimeType ?? "application/octet-stream";
  const filename = safeFilename(attachment.originalName);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${filename}"`,
    },
  });
}

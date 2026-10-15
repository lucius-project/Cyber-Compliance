import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { readEvidenceFile } from "@/lib/evidence-storage";
import { isInlineMimeType } from "@/lib/evidence-file-types";

/**
 * Streams an uploaded evidence attachment from the evidence volume. This is a
 * file-download endpoint, not a data API - mutations still go through Server
 * Actions. `?download=1` forces a download even for viewable types.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  const evidence = await prisma.evidence.findUnique({
    where: { id },
    select: { storedFileName: true, fileName: true, fileMimeType: true },
  });
  if (!evidence?.storedFileName || !evidence.fileMimeType) {
    return new Response("Not found", { status: 404 });
  }

  const data = await readEvidenceFile(evidence.storedFileName);
  if (!data) return new Response("File missing from evidence storage", { status: 404 });

  const forceDownload = request.nextUrl.searchParams.has("download");
  const inline = !forceDownload && isInlineMimeType(evidence.fileMimeType);
  const fileName = evidence.fileName ?? evidence.storedFileName;
  const asciiName = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": evidence.fileMimeType,
      "Content-Length": String(data.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "X-Content-Type-Options": "nosniff",
      // Chrome's built-in PDF viewer refuses to render under a sandbox CSP.
      ...(evidence.fileMimeType !== "application/pdf" && {
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      }),
      "Cache-Control": "private, no-store",
    },
  });
}

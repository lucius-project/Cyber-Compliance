import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { ALLOWED_EVIDENCE_TYPES, MAX_EVIDENCE_FILE_BYTES } from "@/lib/evidence-file-types";

/**
 * Evidence attachments live on disk, outside the database. In Docker this is
 * the `cyber-compliance-evidence` volume mounted at /app/data/evidence; for
 * `npm run dev` it falls back to ./data/evidence (gitignored).
 */
const STORAGE_DIR = path.resolve(process.env.EVIDENCE_STORAGE_DIR ?? path.join(process.cwd(), "data", "evidence"));

/** Stored names are always `<uuid><ext>`; anything else is rejected before touching disk. */
function storedPath(storedFileName: string): string {
  if (!/^[0-9a-f-]{36}\.[a-z0-9]{1,5}$/.test(storedFileName)) {
    throw new Error("Invalid stored evidence file name");
  }
  return path.join(STORAGE_DIR, storedFileName);
}

export type StoredEvidenceFile = {
  storedFileName: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
};

export async function saveEvidenceFile(file: File): Promise<StoredEvidenceFile | { error: string }> {
  if (file.size === 0) return { error: "The selected file is empty" };
  if (file.size > MAX_EVIDENCE_FILE_BYTES) {
    return { error: `File is too large (max ${MAX_EVIDENCE_FILE_BYTES / 1024 / 1024} MB)` };
  }

  const ext = path.extname(file.name).toLowerCase();
  const mimeType = ALLOWED_EVIDENCE_TYPES[ext];
  if (!mimeType) {
    return { error: `File type "${ext || "unknown"}" is not allowed` };
  }

  const storedFileName = `${randomUUID()}${ext}`;
  await mkdir(STORAGE_DIR, { recursive: true });
  await writeFile(storedPath(storedFileName), Buffer.from(await file.arrayBuffer()), { flag: "wx" });

  return {
    storedFileName,
    fileName: path.basename(file.name).slice(0, 255),
    fileMimeType: mimeType,
    fileSize: file.size,
  };
}

export async function readEvidenceFile(storedFileName: string): Promise<Buffer | null> {
  try {
    return await readFile(storedPath(storedFileName));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function deleteEvidenceFile(storedFileName: string): Promise<void> {
  try {
    await unlink(storedPath(storedFileName));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}

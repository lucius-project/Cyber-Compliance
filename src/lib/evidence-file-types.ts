// Client-safe upload rules shared by the evidence form and src/lib/evidence-storage.ts.

export const MAX_EVIDENCE_FILE_BYTES = 25 * 1024 * 1024;

/**
 * Accepted upload types, keyed by extension. The extension decides the stored
 * MIME type (never the browser-supplied one), so a renamed .html can't be
 * served back as a page. Only the image types are ever shown inline.
 */
export const ALLOWED_EVIDENCE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".log": "text/plain",
  ".json": "application/json",
  ".xml": "application/xml",
  ".msg": "application/vnd.ms-outlook",
  ".eml": "message/rfc822",
  ".zip": "application/zip",
};

const INLINE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf"]);

export const EVIDENCE_ACCEPT_ATTR = Object.keys(ALLOWED_EVIDENCE_TYPES).join(",");

export function isImageMimeType(mimeType: string | null | undefined): boolean {
  return !!mimeType && mimeType.startsWith("image/");
}

export function isInlineMimeType(mimeType: string): boolean {
  return INLINE_MIME_TYPES.has(mimeType);
}

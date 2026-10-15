"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, FileText, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EVIDENCE_ACCEPT_ATTR, MAX_EVIDENCE_FILE_BYTES } from "@/lib/evidence-file-types";

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function pastedScreenshotName(type: string): string {
  const ext = type === "image/jpeg" ? "jpg" : (type.split("/")[1] ?? "png");
  const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
  return `screenshot-${stamp}.${ext}`;
}

/**
 * File picker for evidence uploads. Besides browsing, it accepts drag-and-drop
 * and Ctrl+V of a clipboard image (e.g. after Win+Shift+S) anywhere on the
 * page; text pastes into other fields are left alone. The chosen file always
 * ends up in the real `<input type="file" name="file">`, so the surrounding
 * `<form action>` submits it like any other field.
 */
export function EvidenceFileInput({ onFileChosen }: { onFileChosen?: (file: File, pasted: boolean) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<{ file: File; previewUrl: string | null } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFileChosenRef = useRef(onFileChosen);
  useEffect(() => {
    onFileChosenRef.current = onFileChosen;
  });

  // Free the blob preview URL whenever it's replaced or the component unmounts.
  useEffect(() => {
    const url = chosen?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [chosen]);

  function setFile(next: File | null) {
    setChosen(
      next ? { file: next, previewUrl: next.type.startsWith("image/") ? URL.createObjectURL(next) : null } : null
    );
  }

  function selectFile(next: File, pasted: boolean) {
    const input = inputRef.current;
    if (!input) return;
    if (next.size > MAX_EVIDENCE_FILE_BYTES) {
      setError(`File is too large (max ${MAX_EVIDENCE_FILE_BYTES / 1024 / 1024} MB)`);
      return;
    }
    const transfer = new DataTransfer();
    transfer.items.add(next);
    input.files = transfer.files;
    setError(null);
    setFile(next);
    onFileChosenRef.current?.(next, pasted);
  }

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    setFile(null);
    setError(null);
  }

  // Clipboard screenshots, and clearing the preview when React resets the form after submit.
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const item = Array.from(event.clipboardData?.items ?? []).find((i) => i.kind === "file");
      const pastedFile = item?.getAsFile();
      if (!pastedFile) return;
      event.preventDefault();
      const named = pastedFile.type.startsWith("image/")
        ? new File([pastedFile], pastedScreenshotName(pastedFile.type), { type: pastedFile.type })
        : pastedFile;
      selectFile(named, true);
    }
    const form = inputRef.current?.form;
    const onReset = () => {
      setFile(null);
      setError(null);
    };
    document.addEventListener("paste", onPaste);
    form?.addEventListener("reset", onReset);
    return () => {
      document.removeEventListener("paste", onPaste);
      form?.removeEventListener("reset", onReset);
    };
    // selectFile only touches refs and state setters, so binding once is safe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        id="evidenceFile"
        name="file"
        type="file"
        accept={EVIDENCE_ACCEPT_ATTR}
        className="sr-only"
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) selectFile(chosen, false);
          else clear();
        }}
      />

      {chosen ? (
        <div className="flex items-start gap-3 rounded-md border border-slate-200 p-3">
          {chosen.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={chosen.previewUrl} alt="Preview" className="h-20 w-28 rounded border border-slate-200 object-cover" />
          ) : (
            <div className="flex h-20 w-28 items-center justify-center rounded border border-slate-200 bg-slate-50">
              <FileText className="size-8 text-slate-400" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">{chosen.file.name}</p>
            <p className="text-xs text-slate-500">{formatFileSize(chosen.file.size)}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Remove file" onClick={clear}>
            <X className="size-4 text-slate-400" />
          </Button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) selectFile(dropped, false);
          }}
          className={cn(
            "flex flex-col items-center gap-2 rounded-md border-2 border-dashed px-4 py-6 text-center transition-colors",
            dragging ? "border-blue-400 bg-blue-50" : "border-slate-200"
          )}
        >
          <Upload className="size-6 text-slate-400" />
          <p className="text-sm text-slate-600">
            Drag a file here,{" "}
            <button
              type="button"
              className="font-medium text-blue-600 hover:underline"
              onClick={() => inputRef.current?.click()}
            >
              browse
            </button>
            , or paste a screenshot
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <ClipboardPaste className="size-3.5" />
            Win+Shift+S, then Ctrl+V on this page · PDF, Office, images, text · max{" "}
            {MAX_EVIDENCE_FILE_BYTES / 1024 / 1024} MB
          </p>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

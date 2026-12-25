"use client";

import type { OcrProgressState } from "@/features/menulens/types";

export interface LocalOcrOptions {
  languages?: string;
  signal?: AbortSignal;
  onProgress?: (state: OcrProgressState) => void;
}

/**
 * Runs on-device OCR inside a Tesseract.js Web Worker (off the main UI thread).
 * Photos stay completely in browser memory and are never uploaded.
 */
export async function runLocalTesseractOcr(
  imageFile: File,
  options: LocalOcrOptions = {},
): Promise<string> {
  const { languages = "eng+hin+mar", signal, onProgress } = options;

  if (signal?.aborted) {
    throw new DOMException("OCR cancelled before start.", "AbortError");
  }

  onProgress?.({
    status: "loading_worker",
    progressPercent: 10,
    message: "Loading local Tesseract.js OCR worker (English, Hindi, Marathi)...",
  });

  const { createWorker } = await import("tesseract.js");

  const worker = await createWorker(languages, 1, {
    logger: (info: { status?: string; progress?: number }) => {
      if (signal?.aborted) return;
      if (info.status === "recognizing text") {
        const pct = Math.min(99, Math.max(15, Math.round((info.progress ?? 0) * 100)));
        onProgress?.({
          status: "recognizing",
          progressPercent: pct,
          message: `Recognizing menu text on device (${pct}%)...`,
        });
      }
    },
  });

  const handleAbort = () => {
    void worker.terminate();
  };
  signal?.addEventListener("abort", handleAbort, { once: true });

  try {
    if (signal?.aborted) {
      throw new DOMException("OCR cancelled.", "AbortError");
    }

    const result = await worker.recognize(imageFile);

    if (signal?.aborted) {
      throw new DOMException("OCR cancelled.", "AbortError");
    }

    onProgress?.({
      status: "done",
      progressPercent: 100,
      message: "Local OCR complete. Please review extracted text before applying rules.",
    });

    return result.data.text ?? "";
  } finally {
    signal?.removeEventListener("abort", handleAbort);
    await worker.terminate();
  }
}

"use client";

import { FileText } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

type FilePreviewProps = { file: File };

const isPdf = (file: File) => file.name.toLowerCase().endsWith(".pdf");

/**
 * An object URL of the file, created on subscribe and revoked on unsubscribe (file change or unmount).
 * Null on the server and on the first render, so the <img> is only rendered once it has a src.
 */
function useObjectUrl(file: File, enabled: boolean) {
  const store = useMemo(() => {
    const current: { url: string | null } = { url: null };
    return {
      subscribe: () => {
        if (!enabled) return () => undefined;
        const made = URL.createObjectURL(file);
        current.url = made;
        return () => {
          URL.revokeObjectURL(made);
          current.url = null;
        };
      },
      snapshot: () => current.url,
    };
  }, [file, enabled]);
  return useSyncExternalStore(store.subscribe, store.snapshot, () => null);
}

/** Renders page 1 through the lazily loaded pdf.js adapter. Returns false when it cannot be drawn. */
function usePdfPage(file: File, enabled: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let close: (() => Promise<void>) | undefined;
    (async () => {
      try {
        const pdf = await import("@/lib/validation/adapters/load-pdf");
        const opened = await pdf.openPdf(new Uint8Array(await file.arrayBuffer()), controller.signal);
        close = opened.close;
        if (!opened.doc) throw new Error("unreadable");
        const page = await pdf.renderFirstPage(opened.doc, controller.signal);
        const target = canvas.current;
        if (!target || controller.signal.aborted) return;
        const width = 240;
        target.width = width;
        target.height = Math.round((page.height / page.width) * width);
        target.getContext("2d")?.drawImage(page.canvas, 0, 0, target.width, target.height);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        await close?.();
      }
    })();
    return () => controller.abort();
  }, [file, enabled]);
  return { canvas, ok: !failed };
}

/** File name, size, a preview (image or PDF page 1) and nothing else: the file stays in memory. */
export function FilePreview({ file }: FilePreviewProps) {
  const t = useTranslations("upload.file");
  const format = useFormatter();
  const pdf = isPdf(file);
  const imageUrl = useObjectUrl(file, !pdf);
  const { canvas, ok: pdfOk } = usePdfPage(file, pdf);
  const mb = file.size >= 1024 * 1024;
  const size = format.number(mb ? file.size / (1024 * 1024) : file.size / 1024, { maximumFractionDigits: mb ? 1 : 0 });

  return (
    <figure className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex h-60 w-44 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-canvas">
        {pdf ? (
          pdfOk ? (
            <canvas ref={canvas} role="img" aria-label={t("pdfPreview", { name: file.name })} className="max-h-full max-w-full" />
          ) : (
            <FileText aria-hidden="true" className="size-12 text-ink-muted" />
          )
        ) : imageUrl ? (
          // An object URL of the user's own file: next/image cannot optimise it, and it must not leave the browser.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={t("previewAlt", { name: file.name })} className="max-h-full max-w-full object-contain" />
        ) : null}
      </div>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <span className="text-sm text-ink-muted">{t("selected")}</span>
        <span className="break-all font-semibold text-ink">{file.name}</span>
        <span className="text-sm text-ink-muted">{t(mb ? "sizeMb" : "sizeKb", { size })}</span>
        {pdf && !pdfOk && <span className="text-sm text-ink-muted">{t("previewUnavailable")}</span>}
      </figcaption>
    </figure>
  );
}

"use client";

import { FileUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

type DropzoneProps = {
  onFiles: (files: FileList | null) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Translated gate rejection, shown inline under the zone. */
  error?: string;
};

/** Drag and drop target plus a keyboard-operable Browse button. The file is only read in this browser. */
export function Dropzone({ onFiles, inputRef, error }: DropzoneProps) {
  const t = useTranslations("upload.dropzone");
  const uid = useId();
  const [over, setOver] = useState(false);
  const limitsId = `${uid}-limits`;
  const errorId = `${uid}-error`;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center gap-3 rounded-card border-2 border-dashed px-6 py-10 text-center",
        over ? "border-brand-700 bg-brand-50" : "border-line bg-surface",
        error && "border-danger",
      )}
    >
      <FileUp aria-hidden="true" className="size-10 text-brand-700" />
      <p className="text-base text-ink">{t("prompt")}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-describedby={error ? `${limitsId} ${errorId}` : limitsId}
        className="rounded-control border-2 border-brand-700 bg-surface px-5 py-2 font-semibold text-brand-700 hover:bg-brand-50"
      >
        {t("browse")}
      </button>
      <p id={limitsId} className="text-sm text-ink-muted">
        {t("limits")}
      </p>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={(e) => onFiles(e.target.files)}
      />
    </div>
  );
}

type SourceNotesProps = {
  source: string;
  englishNote?: string;
};

export function SourceNotes({ source, englishNote }: SourceNotesProps) {
  return (
    <div className="flex flex-col gap-1 text-sm text-ink-muted">
      <p>{source}</p>
      {englishNote && <p>{englishNote}</p>}
    </div>
  );
}

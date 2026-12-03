import { TriangleAlert } from "lucide-react";

import { cn } from "@/utils/classname";

/** What a replacement rebuilds, per single-file type. */
const REBUILD_NOTES: Record<string, string> = {
  "genomic.fna":
    "The JBrowse2 assembly is rebuilt. BLAST is rebuilt when the version is released (Sync).",
  "genomic.gff":
    "The gene index, gene synonyms and the JBrowse2 annotation track are rebuilt.",
  "rna.fna":
    "The search index is rebuilt. BLAST is rebuilt when the version is released (Sync).",
  "cds.fna": "The search index is rebuilt.",
  "protein.faa":
    "The search index is rebuilt. BLAST is rebuilt when the version is released (Sync).",
  "dsrna.csv": "The dsRNA index is rebuilt.",
};

type ReplaceFileNoticeProps = {
  /** Logical file type, e.g. "genomic.fna". */
  fileType: string;
  /** Stored name of the file that is replaced, when known. */
  currentName?: string;
  /** Name of the file the admin picked. */
  newName?: string;
  className?: string;
};

/**
 * Shared replacement copy: names, what gets rebuilt, and the deletion warning.
 * Used by the stand-alone confirmation dialog and inside the GFF mapping
 * dialog, so the two surfaces cannot drift.
 */
const ReplaceFileNotice = ({
  fileType,
  currentName,
  newName,
  className,
}: ReplaceFileNoticeProps) => {
  const note = REBUILD_NOTES[fileType];

  return (
    <div className={cn("space-y-3", className)}>
      <p className="break-words text-sm leading-relaxed text-slate-600">
        This replaces{" "}
        <span className="font-semibold text-slate-900">
          {currentName ?? "the current file"}
        </span>
        {newName ? (
          <>
            {" "}
            with <span className="font-semibold text-slate-900">{newName}</span>
          </>
        ) : null}
        .
      </p>

      {note ? (
        <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-700">
          {note}
        </p>
      ) : null}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <TriangleAlert className="mt-px size-4 shrink-0 text-amber-500" />
        The current file is deleted as soon as the new upload completes.
      </p>
    </div>
  );
};

export default ReplaceFileNotice;

import { Dialog } from "@base-ui/react/dialog";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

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

type ReplaceFileDialogProps = {
  open: boolean;
  /** Stored name of the file that is replaced, when known. */
  currentName?: string;
  /** Name of the file the admin picked. */
  newName: string;
  /** Logical file type, e.g. "genomic.fna". */
  fileType: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Confirmation shown after a file is picked for a READY single-file card.
 * Controlled (no trigger) so the picker stays the only entry point.
 */
const ReplaceFileDialog = ({
  open,
  currentName,
  newName,
  fileType,
  onConfirm,
  onCancel,
}: ReplaceFileDialogProps) => {
  const note = REBUILD_NOTES[fileType];

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-900/40" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-slate-200 bg-white p-6 shadow-lg outline-none">
          <Dialog.Title className="font-display text-xl font-bold text-slate-900">
            Replace {fileType}?
          </Dialog.Title>

          <Dialog.Description className="mt-2 break-words text-sm leading-relaxed text-slate-600">
            This replaces{" "}
            <span className="font-semibold text-slate-900">
              {currentName ?? "the current file"}
            </span>{" "}
            with <span className="font-semibold text-slate-900">{newName}</span>
            .
          </Dialog.Description>

          {note ? (
            <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-700">
              {note}
            </p>
          ) : null}

          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
            <TriangleAlert className="mt-px size-4 shrink-0 text-amber-500" />
            The current file is deleted as soon as the new upload completes.
          </p>

          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close
              render={
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              }
            />
            <Button type="button" variant="destructive" onClick={onConfirm}>
              Replace file
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default ReplaceFileDialog;

import { Dialog } from "@base-ui/react/dialog";

import { Button } from "@/components/ui/button";
import ReplaceFileNotice from "./ReplaceFileNotice";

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

          <Dialog.Description render={<div />} className="mt-2">
            <ReplaceFileNotice
              fileType={fileType}
              currentName={currentName}
              newName={newName}
            />
          </Dialog.Description>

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

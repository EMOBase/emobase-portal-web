import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export type VersionStatus =
  "DRAFT" | "PROCESSING" | "READY" | "ERROR" | "MISSING_REQUIRED_FILE";

export type VersionActionButtonProps = {
  status?: VersionStatus;
  isDefault?: boolean;
  busy?: boolean;
  onRelease?: () => void;
};

/**
 * The "Set as Default" action for a Database Version. The default version has
 * no action: BLAST and JBrowse2 work happens on upload/processing, not release.
 */
export default function VersionActionButton({
  status,
  isDefault = false,
  busy = false,
  onRelease,
}: VersionActionButtonProps) {
  // A non-default version shows Set as Default while READY (and stays visible
  // while busy). The default version has nothing to release.
  const showRelease = !isDefault && (busy || status === "READY");

  if (!showRelease) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <ConfirmDialog
        trigger={
          <Button
            variant="outline"
            disabled={busy}
            aria-busy={busy}
            className="gap-2"
          >
            {busy ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
            {busy ? "Releasing…" : "Set as Default"}
          </Button>
        }
        title="Set as Default"
        description={
          <>
            Are you sure you want to set this version to be the default version?
          </>
        }
        onConfirm={onRelease}
      />
    </div>
  );
}

import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export type VersionStatus =
  "DRAFT" | "PROCESSING" | "READY" | "ERROR" | "MISSING_REQUIRED_FILE";

export type VersionActionButtonProps = {
  status?: VersionStatus;
  isDefault?: boolean;
  busy?: boolean;
  onRelease?: () => void;
  onSync?: () => void;
};

/**
 * The "Set as Default" / "Sync" action for a Database Version.
 *
 * A READY version that is not yet the default can be released ("set as
 * default"); once it is the default the same action re-syncs it. Ported from
 * emobase-web's VersionDetails header.
 */
export default function VersionActionButton({
  status,
  isDefault = false,
  busy = false,
  onRelease,
  onSync,
}: VersionActionButtonProps) {
  // There is one action. A non-default version shows Set as Default (and keeps
  // it visible while busy); a default version shows Sync. status only decides
  // whether the idle Set as Default is available.
  const showRelease = !isDefault && (busy || status === "READY");
  const showSync = isDefault;

  if (!showRelease && !showSync) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      {showRelease && (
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
              Are you sure you want to set this version to be the default
              version?
            </>
          }
          onConfirm={onRelease}
        />
      )}

      {showSync && (
        <Button
          variant="outline"
          onClick={onSync}
          disabled={busy}
          aria-busy={busy}
          className="gap-2"
        >
          {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          {busy ? "Syncing…" : "Sync"}
        </Button>
      )}
    </div>
  );
}

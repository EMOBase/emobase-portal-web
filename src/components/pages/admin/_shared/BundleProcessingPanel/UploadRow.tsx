import { ProgressBar } from "@/components/pages/admin/_shared/FileCard/ProgressBar";
import { RotateCcw } from "lucide-react";
import { ErrorTooltip } from "./ErrorTooltip";
import { PanelRow } from "./PanelRow";
import { UploadPill } from "./StatusPills";
import type { BundleUploadItem } from "./types";
import { uploadErrorKey } from "./utils";

/**
 * A bundle that is still on its way to the system. This is the client-side
 * half of the lifecycle: the archive is on the wire, or it has landed and
 * waits for its extraction job to show up.
 */
export function UploadRow({
  upload,
  onHold,
  onRelease,
  onTouch,
  onDismiss,
  onRetry,
}: {
  upload: BundleUploadItem;
  onHold: (key: string) => void;
  onRelease: (key: string) => void;
  onTouch: (key: string) => void;
  onDismiss?: (uploadId: string) => void;
  onRetry?: () => void;
}) {
  const isFailed = upload.status === "FAILED";
  const errorKey = uploadErrorKey(upload.id);

  return (
    <PanelRow
      name={upload.name}
      pill={<UploadPill status={upload.status} />}
      isFailed={isFailed}
      onHold={() => onHold(errorKey)}
      onRelease={() => onRelease(errorKey)}
      onTouch={() => onTouch(errorKey)}
      onDismiss={() => onDismiss?.(upload.id)}
    >
      <ProgressBar
        progress={upload.status === "UPLOADING" ? upload.progress : 100}
        title={
          upload.status === "UPLOADING"
            ? "Upload bundle"
            : upload.status === "UPLOADED"
              ? "Waiting for extraction"
              : ""
        }
        errorTitle={isFailed ? "Upload failed" : undefined}
        errorAction={
          isFailed && onRetry ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRetry();
              }}
              aria-label="Try uploading again"
              className="inline-flex items-center gap-1 rounded-sm text-[10px] font-bold uppercase tracking-widest text-slate-500 transition-colors hover:text-slate-800 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
            >
              <RotateCcw className="size-3" />
              Try again
            </button>
          ) : undefined
        }
        // Gray for every client-side state (in transit, or waiting
        // for the job to be listed); the orange bar belongs to
        // the system's own job rows.
        theme={isFailed ? "red" : "gray"}
        size="sm"
        showError={isFailed}
        // "Upload failed" names the client-side failure; the network/server
        // message stays in the tooltip behind the icon.
        afterTitleSlot={
          isFailed ? (
            <ErrorTooltip
              label="Bundle upload error"
              message={upload.error || "Upload failed"}
              onOpenChange={(open) =>
                open ? onHold(errorKey) : onRelease(errorKey)
              }
            />
          ) : undefined
        }
      />
    </PanelRow>
  );
}

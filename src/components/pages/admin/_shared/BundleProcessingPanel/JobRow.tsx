import { ProgressBar } from "@/components/pages/admin/_shared/FileCard/ProgressBar";
import { ErrorTooltip } from "./ErrorTooltip";
import { PanelRow } from "./PanelRow";
import { ProgressTooltip } from "./ProgressTooltip";
import { CompletePill, StatusPill } from "./StatusPills";
import type { PanelJobRow } from "./types";
import { jobErrorKey } from "./utils";

/**
 * A job the system is working on - or one that just finished and is still
 * animating out.
 */
export function JobRow({
  row,
  onHold,
  onRelease,
  onTouch,
  onDismiss,
}: {
  row: PanelJobRow;
  onHold: (key: string) => void;
  onRelease: (key: string) => void;
  onTouch: (key: string) => void;
  onDismiss: (jobId: number) => void;
}) {
  const isFailed = !row.completed && row.status === "FAILED";
  const errorKey = jobErrorKey(row.key);

  // Progress is optional: a job that has not published it yet keeps the old
  // indeterminate RUNNING bar. Percent wins over counters; clamp and round for
  // ProgressBar, which appends "%".
  const progress = !row.completed && !isFailed ? row.progress : undefined;
  const rawPercent =
    progress?.percent ??
    (progress?.current !== undefined && progress.total
      ? (progress.current / progress.total) * 100
      : undefined);
  const barProgress =
    row.completed || isFailed
      ? 100
      : rawPercent !== undefined
        ? Math.max(0, Math.min(100, Math.round(rawPercent)))
        : row.status === "RUNNING"
          ? 50
          : 10;
  const barTitle =
    row.completed || isFailed
      ? ""
      : progress?.message ||
        (progress?.phase === "extracting" && progress.total
          ? `Extracting (${progress.current ?? 0}/${progress.total} files)`
          : row.description || "Extract bundle");
  // The file being written is detail, not headline: it goes into the info
  // tooltip while the label stays "Extracting (14/31 files)". The tooltip says
  // what is happening, so the bare file name is not ambiguous.
  const currentFile =
    progress?.details && typeof progress.details.file === "string"
      ? progress.details.file
      : undefined;
  const currentFileHint = currentFile
    ? progress?.phase === "extracting"
      ? `Extracting file ${currentFile}`
      : `Processing file ${currentFile}`
    : undefined;

  return (
    <PanelRow
      name={row.name}
      pill={
        row.completed ? <CompletePill /> : <StatusPill status={row.status} />
      }
      isFailed={isFailed}
      onHold={() => onHold(errorKey)}
      onRelease={() => onRelease(errorKey)}
      onTouch={() => onTouch(errorKey)}
      onDismiss={() => onDismiss(row.key)}
    >
      {/* Bar for every row shape: a witnessed failure keeps its
          element from the active state, so progress transitions to
          100% (red, ERROR label) exactly like a completion does. */}
      <ProgressBar
        progress={barProgress}
        title={barTitle}
        errorTitle={isFailed ? "Processing failed" : undefined}
        theme={row.completed ? "green" : isFailed ? "red" : "orange"}
        size="sm"
        showComplete={row.completed}
        showError={isFailed}
        // The failure kind is in the label; the error text lives behind the
        // icon next to it. Upload failures say "Upload failed" instead, so the
        // two sides of the pipeline never look the same.
        afterTitleSlot={
          isFailed ? (
            <ErrorTooltip
              label="Bundle extraction error"
              message={row.error || "Processing failed"}
              onOpenChange={(open) =>
                open ? onHold(errorKey) : onRelease(errorKey)
              }
            />
          ) : currentFileHint ? (
            <ProgressTooltip label="Current file" message={currentFileHint} />
          ) : undefined
        }
      />
    </PanelRow>
  );
}

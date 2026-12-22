import type { ReactNode } from "react";

import { cn } from "@/utils/classname";

export function ProgressBar({
  progress,
  title,
  errorTitle,
  theme = "orange",
  showComplete = false,
  showError = false,
  size = "md",
  afterTitleSlot,
  errorAction,
}: {
  progress: number;
  title: string;
  /** Visible label used instead of `title` when `showError` is set. Without
      it a failed bar stays label-less (the FileCard behaviour). */
  errorTitle?: string;
  /** Replaces the right-hand "ERROR" text with an action (e.g. Try again)
      when the failure is recoverable. */
  errorAction?: ReactNode;
  theme?: "orange" | "blue" | "gray" | "red" | "green";
  showComplete?: boolean;
  showError?: boolean;
  size?: "sm" | "md";
  /** Rendered immediately after the title, e.g. an info icon with details
      that are too long for the label itself. */
  afterTitleSlot?: ReactNode;
}) {
  const barColor =
    theme === "blue"
      ? "bg-blue-700"
      : theme === "gray"
        ? "bg-slate-400"
        : theme === "red"
          ? "bg-red-500"
          : theme === "green"
            ? "bg-green-500"
            : "bg-orange-500";
  const accentColor =
    theme === "blue"
      ? "text-blue-700"
      : theme === "gray"
        ? "text-slate-500"
        : theme === "red"
          ? "text-red-500"
          : theme === "green"
            ? "text-green-600"
            : "text-orange-500";

  const isComplete = showComplete && progress === 100;

  return (
    <div className="w-full space-y-1.5">
      <div
        className={cn(
          "flex items-center justify-between font-bold uppercase tracking-widest",
          size === "sm" ? "text-[10px]" : "text-xs",
        )}
      >
        {/* Left label: title, with an optional icon after it */}
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <span
            className={cn(
              "min-w-0 truncate",
              showError
                ? errorTitle
                  ? "text-red-500"
                  : "invisible"
                : title
                  ? accentColor
                  : "invisible",
            )}
            title={showError ? errorTitle : title || undefined}
          >
            {(showError ? errorTitle : title) || "·"}
          </span>
          {afterTitleSlot ? (
            <span className="flex shrink-0 items-center">{afterTitleSlot}</span>
          ) : null}
        </div>
        {/* Right label: ERROR, COMPLETE, an action, or blank */}
        {showError && errorAction ? (
          <span className="shrink-0">{errorAction}</span>
        ) : (
          <span
            className={cn(
              "shrink-0",
              showError
                ? "text-red-500"
                : isComplete
                  ? accentColor
                  : "text-slate-400",
            )}
          >
            {showError
              ? "ERROR"
              : isComplete
                ? "COMPLETE"
                : title
                  ? `${progress}%`
                  : ""}
          </span>
        )}
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            barColor,
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

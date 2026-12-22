import * as React from "react";
import { Upload } from "lucide-react";

import { useFileDrop } from "./useFileDrop";

/**
 * Wraps a section or list of file cards so files dropped anywhere inside it are
 * handled by `onDrop`. Shows an overlay while a file drag is over the zone.
 */
export function FileDropZone({
  onDrop,
  enabled = true,
  label = "Drop files to upload",
  className,
  children,
}: {
  onDrop: (files: File[]) => void;
  enabled?: boolean;
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { isDraggingOver, dropHandlers } = useFileDrop({ onDrop, enabled });

  return (
    <div {...dropHandlers} className="relative">
      <div className={className}>{children}</div>
      {/* The overlay is a sibling of the styled content wrapper so layout
          utilities like `space-y-*` or `grid gap-*` never apply to it or
          shrink its inset-0 box. */}
      {isDraggingOver ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/80">
          <span className="flex items-center gap-2 rounded-lg bg-white/90 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm">
            <Upload className="size-4" />
            {label}
          </span>
        </div>
      ) : null}
    </div>
  );
}

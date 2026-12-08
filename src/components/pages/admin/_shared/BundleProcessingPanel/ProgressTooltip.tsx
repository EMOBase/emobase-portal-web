import { Tooltip } from "@base-ui/react/tooltip";
import { Info } from "lucide-react";

/**
 * A quiet info icon next to a running row's progress label. The detailed
 * bit the row deliberately does not show (currently the file being written)
 * lives in the tooltip, so the label stays short and the row keeps its height.
 */
export function ProgressTooltip({
  label,
  message,
}: {
  label: string;
  message?: string;
}) {
  if (!message) return null;

  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger
          type="button"
          aria-label={label}
          className="flex cursor-help items-center text-slate-400"
        >
          {/* No padding: the 14px icon must fit inside the label line's
              15px box (10px * lh 1.5) or the row grows when progress
              starts. */}
          <Info className="size-3.5" />
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner
            side="top"
            sideOffset={6}
            // Same overlay tier as the error tooltip: above the whole
            // corner stack (panel z-90, toasts z-100).
            className="z-[110]"
          >
            <Tooltip.Popup className="max-w-xs break-all rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-md outline-none">
              {message}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

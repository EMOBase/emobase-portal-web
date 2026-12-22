import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/classname";

/**
 * Placeholder for a {@link FileCard}. It mirrors the real card's height and
 * column widths so the list does not jump when the detail response arrives.
 */
export function FileCardSkeleton({
  size = "md",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center border border-slate-200 bg-white",
        size === "sm" ? "gap-4 rounded-lg p-4" : "gap-5 rounded-xl p-5",
        className,
      )}
    >
      <Skeleton
        className={cn(
          "shrink-0",
          size === "sm" ? "size-9 rounded-lg" : "size-11 rounded-full",
        )}
      />

      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton
          className={cn(
            size === "sm" ? "h-3.5 w-36" : "h-4 w-44",
            "max-w-full",
          )}
        />
        <Skeleton className="h-2.5 w-24" />
      </div>

      <div
        className={cn(
          "flex w-1/2 items-center",
          size === "sm" ? "gap-3" : "gap-4",
        )}
      >
        <Skeleton
          className={cn("flex-1", size === "sm" ? "h-7" : "h-8 rounded-lg")}
        />
        {size === "sm" ? (
          <div className="flex w-8 shrink-0 justify-center">
            <Skeleton className="size-4" />
          </div>
        ) : (
          <div className="flex w-32 shrink-0 justify-end">
            <Skeleton className="h-6 w-20 rounded-sm" />
          </div>
        )}
      </div>
    </div>
  );
}

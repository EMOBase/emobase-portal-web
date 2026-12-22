import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder matching the shape of an {@link AssemblyCard}. */
export function AssemblyCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
    >
      <Skeleton className="h-52 w-full rounded-none" />

      <div className="flex flex-grow flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-40 max-w-full" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="size-8 rounded-lg" />
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32 max-w-full" />
        </div>
      </div>
    </article>
  );
}

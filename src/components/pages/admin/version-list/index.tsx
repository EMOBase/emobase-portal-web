import * as React from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { CheckCircle2, Download, History, Loader2, Trash2 } from "lucide-react";

import CreateVersionButton from "./CreateVersionButton";
import { POLL_INTERVAL_MS } from "../_shared/polling";
import { cn } from "@/utils/classname";
import { formatDate } from "./utils";
import { formatBytes } from "@/utils/format";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toaster";
import genomicsService, { type VersionItem } from "@/utils/services/genomics";
import { versionDownloadUrl } from "@/utils/url";
import useService from "@/hooks/useService";
import useAsyncData from "@/hooks/useAsyncData";

const statusStyles: Record<VersionItem["status"], string> = {
  PROCESSING: "bg-amber-50 text-amber-600 border-amber-200/50",
  READY: "bg-emerald-50 text-emerald-600 border-emerald-200/50",
  DRAFT: "bg-slate-100 text-slate-500 border-slate-200/50",
  ERROR: "bg-red-50 text-red-600 border-red-200/50",
  MISSING_REQUIRED_FILE: "bg-slate-100 text-slate-500 border-slate-200/50",
};

const PAGE_SIZE = 100;

const DEFAULT_VERSION_HINT =
  "The default version is the live release: it is what visitors see first in search and the genome browser, and the only one available in BLAST. Earlier versions remain available to browse.";

function TooltipPopup({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner side="bottom" sideOffset={6} className="z-50">
        <Tooltip.Popup
          className={cn(
            "rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-md outline-none",
            className,
          )}
        >
          {label}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  );
}

function StatusBadge({
  status,
  isDefault,
}: {
  status: VersionItem["status"];
  isDefault?: boolean;
}) {
  const label =
    status === "READY" && isDefault ? "LIVE" : status.replaceAll("_", " ");
  return (
    <span
      className={cn(
        "inline-block rounded-sm border px-2 py-0.5 text-xs font-bold uppercase tracking-wider",
        statusStyles[status],
      )}
    >
      {label}
    </span>
  );
}

function VersionRowSkeleton() {
  return (
    <tr aria-hidden="true">
      <td className="px-6 py-4">
        <Skeleton className="h-4 w-32 max-w-full" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-5 w-20 rounded-sm" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-4 w-24" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="px-6 py-4">
        <div className="flex justify-end gap-1">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </td>
    </tr>
  );
}

export default function VersionsManager() {
  const { fetchVersions, createVersion, deleteVersion, releaseVersion } =
    useService(genomicsService);

  const [refreshKey, setRefreshKey] = React.useState(0);
  const [pendingName, setPendingName] = React.useState<string | null>(null);

  const { data, error, isInitialLoading, isRefreshing } = useAsyncData(
    () => fetchVersions({ page: 1, pageSize: PAGE_SIZE }),
    [refreshKey, fetchVersions],
  );

  const versions = data?.data.versions ?? [];
  const total = data?.data.total ?? 0;
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : String(error)
    : null;

  const refresh = () => setRefreshKey((prev) => prev + 1);

  async function run(action: () => Promise<unknown>, name: string) {
    setPendingName(name);
    try {
      await action();
      toastManager.add({
        type: "success",
        title: `Release started for ${name}`,
        description:
          "Rebuilding BLAST databases and updating JBrowse2 defaults.",
      });
      refresh();
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to set version ${name} as default`,
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPendingName(null);
    }
  }

  // Release jobs run in workers; keep the list's status pills fresh while any
  // version (including this one's uploads) is processing.
  const anyProcessing = versions.some(
    (version) => version.status === "PROCESSING",
  );
  React.useEffect(() => {
    if (!anyProcessing) return;
    const timer = window.setInterval(
      () => setRefreshKey((prev) => prev + 1),
      POLL_INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [anyProcessing]);

  return (
    <div className="mx-auto max-w-6xl space-y-8" aria-busy={isInitialLoading}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
              Data Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage the genomic data shown across all EMOBase sites
            </p>
          </div>
          <CreateVersionButton onCreate={(name) => createVersion({ name })} />
        </div>
        <div className="max-w-3xl space-y-2 text-sm text-slate-500">
          <p>
            Each version is one data release shared by all species. It consists
            of assemblies, one per species (e.g. <i>Tribolium castaneum</i>,
            Tcas5.2), and orthology tables linking genes across species. An
            assembly is the collection of data for that genome assembly: genome
            sequence, gene annotations, transcript and protein sequences, gene
            synonyms, dsRNAs and genome browser tracks.
          </p>
          <p>
            Community Coordinators work within an existing version: open the
            version being prepared (or the current default), then create an
            assembly for their species, update the data in it, or remove the
            whole assembly with all its data.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <History className="size-5 text-blue-700" />
            <h2 className="text-lg font-bold text-slate-800">
              Version History
            </h2>
          </div>
          {!isInitialLoading && !error && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {isRefreshing ? (
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              ) : null}
              Showing {versions.length} of {total}
            </span>
          )}
        </div>

        {errorMessage ? (
          <div className="border-b border-rose-100 bg-rose-50 px-6 py-3 text-sm font-medium text-rose-600">
            {errorMessage}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-6 py-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                  Version Name
                </th>
                <th className="px-6 py-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                  Status
                </th>
                <th className="px-6 py-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                  Created Date
                </th>
                <th className="px-6 py-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                  Total Size
                </th>
                <th className="px-6 py-3 text-right text-xs font-bold uppercase tracking-widest text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isInitialLoading ? (
                Array.from({ length: 5 }, (_, index) => (
                  <VersionRowSkeleton key={`skeleton-${index}`} />
                ))
              ) : versions.length > 0 ? (
                versions.map((version) => (
                  <tr
                    key={version.id}
                    className="group transition-colors hover:bg-slate-50"
                  >
                    <td className="relative px-6 py-4">
                      <div className="absolute bottom-1/4 left-0 top-1/4 w-0.5 rounded-r-full bg-blue-700 opacity-0 transition-opacity group-hover:opacity-100" />
                      <div className="flex items-center gap-2">
                        <a
                          href={`/admin/versions/${encodeURIComponent(version.name)}`}
                          className="font-semibold tracking-tight text-slate-700 transition-colors hover:text-blue-700"
                        >
                          {version.name}
                        </a>
                        {version.isDefault && (
                          <Tooltip.Provider>
                            <Tooltip.Root>
                              <Tooltip.Trigger
                                type="button"
                                className="cursor-help rounded-sm bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700"
                              >
                                DEFAULT
                              </Tooltip.Trigger>
                              <TooltipPopup
                                className="max-w-xs px-3 py-2 font-normal leading-relaxed"
                                label={DEFAULT_VERSION_HINT}
                              />
                            </Tooltip.Root>
                          </Tooltip.Provider>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge
                        status={version.status}
                        isDefault={version.isDefault}
                      />
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(version.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-500">
                      {formatBytes(version.totalFileSize)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {version.status === "DRAFT" ||
                        version.status === "MISSING_REQUIRED_FILE" ? (
                          <Tooltip.Provider>
                            <Tooltip.Root>
                              <ConfirmDialog
                                trigger={
                                  <Tooltip.Trigger
                                    type="button"
                                    disabled={pendingName === version.name}
                                    className="rounded-lg p-2 text-slate-300 transition-colors hover:text-rose-500 disabled:opacity-50"
                                    aria-label="Delete version"
                                  >
                                    <Trash2 className="size-4" />
                                  </Tooltip.Trigger>
                                }
                                title="Delete version"
                                description={
                                  <>
                                    Are you sure you want to delete version{" "}
                                    <span className="font-semibold text-slate-700">
                                      {version.name}
                                    </span>
                                    ? This action cannot be undone.
                                  </>
                                }
                                confirmLabel="Delete"
                                destructive
                                onConfirm={async () => {
                                  await deleteVersion(version.name);
                                  refresh();
                                }}
                              />
                              <TooltipPopup label="Delete version" />
                            </Tooltip.Root>
                          </Tooltip.Provider>
                        ) : (
                          <>
                            {version.status === "READY" &&
                              !version.isDefault && (
                                <Tooltip.Provider>
                                  <Tooltip.Root>
                                    <ConfirmDialog
                                      trigger={
                                        <Tooltip.Trigger
                                          type="button"
                                          disabled={
                                            pendingName === version.name
                                          }
                                          className="rounded-lg p-2 text-slate-300 transition-colors hover:text-blue-500 disabled:opacity-50"
                                          aria-label="Set as default"
                                        >
                                          <CheckCircle2 className="size-4" />
                                        </Tooltip.Trigger>
                                      }
                                      title="Set as Default"
                                      description={
                                        <>
                                          Are you sure you want to set version{" "}
                                          <span className="font-semibold text-slate-700">
                                            {version.name}
                                          </span>{" "}
                                          to be the default version?
                                        </>
                                      }
                                      onConfirm={async () => {
                                        await run(
                                          () => releaseVersion(version.name),
                                          version.name,
                                        );
                                      }}
                                    />
                                    <TooltipPopup label="Set as default" />
                                  </Tooltip.Root>
                                </Tooltip.Provider>
                              )}
                            <Tooltip.Provider>
                              <Tooltip.Root>
                                <Tooltip.Trigger
                                  render={
                                    <a
                                      target="_blank"
                                      className="rounded-lg p-2 text-slate-300 transition-colors hover:text-blue-700"
                                      aria-label="Download files"
                                      href={versionDownloadUrl(version.name)}
                                      rel="noopener noreferrer"
                                    />
                                  }
                                >
                                  <Download className="size-4" />
                                </Tooltip.Trigger>
                                <TooltipPopup label="Download files" />
                              </Tooltip.Root>
                            </Tooltip.Provider>
                            {!version.isDefault && (
                              <Tooltip.Provider>
                                <Tooltip.Root>
                                  <ConfirmDialog
                                    trigger={
                                      <Tooltip.Trigger
                                        type="button"
                                        disabled={pendingName === version.name}
                                        className="rounded-lg p-2 text-slate-300 transition-colors hover:text-rose-500 disabled:opacity-50"
                                        aria-label="Delete version"
                                      >
                                        <Trash2 className="size-4" />
                                      </Tooltip.Trigger>
                                    }
                                    title="Delete version"
                                    description={
                                      <>
                                        Are you sure you want to delete version{" "}
                                        <span className="font-semibold text-slate-700">
                                          {version.name}
                                        </span>
                                        ? This action cannot be undone.
                                      </>
                                    }
                                    confirmLabel="Delete"
                                    destructive
                                    onConfirm={async () => {
                                      await deleteVersion(version.name);
                                      refresh();
                                    }}
                                  />
                                  <TooltipPopup label="Delete version" />
                                </Tooltip.Root>
                              </Tooltip.Provider>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-sm text-slate-400"
                  >
                    {error ? "Could not load versions" : "No version found"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import * as React from "react";
import { ChevronRight, Plus } from "lucide-react";

import AddJBrowseTrackButton, {
  BatchTrackDropDialog,
  SingleJBrowseTrackDialog,
} from "./AddJBrowseTrackButton";
import { JBrowseTrackBundleUpload } from "./JBrowseTrackBundleUpload";
import { GffFileCard, JBrowseTrackFileCard, SynonymFileCard } from "./FileCard";
import { getTrackMetadata } from "./FileCard/trackMetadata";
import { BundleProcessingPanel } from "../_shared/BundleProcessingPanel";
import { ErrorState, errorMessage } from "../_shared/ErrorState";
import {
  FileCard,
  FileCardSkeleton,
  toFileDetails,
  type FileStatus,
} from "../_shared/FileCard";
import {
  isBundleArchive,
  isGzipFile,
  validateUploadFile,
} from "../_shared/FileCard/validation";
import { FileDropZone } from "../_shared/FileDropZone";
import { POLL_INTERVAL_MS } from "../_shared/polling";
import { useBundleUploads } from "../_shared/useBundleUploads";
import { toastManager } from "@/components/ui/toaster";
import { Skeleton } from "@/components/ui/skeleton";
import genomicsService, {
  type FileDetail,
  type VersionDetailFiles,
} from "@/utils/services/genomics";
import useAsyncData from "@/hooks/useAsyncData";
import useService from "@/hooks/useService";
import { formatBytes } from "@/utils/format";
import { uploadedFileDownloadUrl } from "@/utils/url";

type MainFileConfig = {
  category: string;
  icon: string;
};

// dsRNA data is accepted for every species now (it used to be Tcas-only).
const MAIN_FILE_CONFIGS: Record<string, MainFileConfig> = {
  "genomic.fna": { category: "Genome Sequence", icon: "file-text" },
  "genomic.gff": { category: "Genome Annotation", icon: "hash" },
  "rna.fna": { category: "RNA Sequences", icon: "microscope" },
  "cds.fna": { category: "Coding Sequences", icon: "braces" },
  "protein.faa": { category: "Protein Sequences", icon: "dna" },
  "dsrna.csv": { category: "dsRNA Silencing", icon: "syringe" },
};

const UNCATEGORIZED_TRACK_CATEGORY = "__uncategorized__";

function trackCategoryKey(category?: string) {
  return category?.trim() || UNCATEGORIZED_TRACK_CATEGORY;
}

function computeFileStatus(fileDetail?: FileDetail | null): {
  status: FileStatus["status"];
  progress: number;
  progressTitle: string;
  error: string;
} {
  let status: FileStatus["status"] = "PENDING";
  let progress = 0;
  let progressTitle = "";
  let error = "";

  if (!fileDetail) {
    return { status, progress, progressTitle, error };
  }

  if (fileDetail.uploadStatus === "FAILED") {
    status = "ERROR";
    error = "Upload failed";
    progress = 100;
  } else if (fileDetail.uploadStatus === "UPLOADING") {
    status = "PAUSED";
    progress = 50;
    progressTitle = "INTERRUPTED";
  } else {
    const jobs = fileDetail.jobs || [];
    const failedJob = jobs.find((j) => j.status === "FAILED");
    const activeJob = jobs.find(
      (j) => j.status === "RUNNING" || j.status === "PENDING",
    );

    if (failedJob) {
      status = "ERROR";
      error = failedJob.error || "Processing failed";
      progress = 100;
    } else if (activeJob) {
      status = "PROCESSING";
      const doneJobsCount = jobs.filter((j) => j.status === "DONE").length;
      progress = Math.min(100, Math.max(10, doneJobsCount * 20));
      progressTitle = activeJob.description || "PROCESSING DATA";
    } else {
      status = "READY";
      progress = 100;
    }
  }

  return { status, progress, progressTitle, error };
}

export default function VersionAssemblyUpload({
  versionName,
  assemblyId,
}: {
  versionName: string;
  assemblyId: string;
}) {
  const { fetchAssemblyVersionDetail } = useService(genomicsService);

  const [refreshToken, setRefreshToken] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshToken((n) => n + 1), []);

  const { data, error, isInitialLoading } = useAsyncData(
    () => fetchAssemblyVersionDetail(versionName, assemblyId),
    [versionName, assemblyId, fetchAssemblyVersionDetail, refreshToken],
  );

  const loadFailed = Boolean(error) && !data;

  // Keep the empty fallback stable so the hook's job list does not change
  // identity on every render before the first detail response arrives.
  const bundleFiles = React.useMemo(
    () => data?.data?.files?.["jbrowse.track.bundle"] ?? [],
    [data],
  );

  // The bundle archives and their extraction jobs live in the floating
  // processing panel, not in the page: the panel owns the whole lifecycle of
  // an archive, from the first byte to its extraction.
  const {
    jobs: bundleJobs,
    uploads: bundleUploads,
    pendingUploads: pendingBundleUploads,
    addBundle: handleAddBundle,
    updateBundle: updateBundleUpload,
    retryUpload: retryBundleUpload,
    dismissUpload: dismissBundleUpload,
  } = useBundleUploads({
    bundleFiles,
    jobType: "JBROWSE.TRACK.BUNDLE",
  });

  const assemblyName = data?.data?.name ?? assemblyId;
  const speciesCode = data?.data?.speciesCode ?? "";
  const versionFiles: VersionDetailFiles = data?.data?.files ?? {};

  const mainFiles = React.useMemo<FileStatus[]>(() => {
    return Object.entries(MAIN_FILE_CONFIGS).map(([fileName, config]) => {
      const fileDetail = versionFiles[fileName as keyof VersionDetailFiles] as
        FileDetail | null | undefined;
      const { status, progress, progressTitle, error } =
        computeFileStatus(fileDetail);

      const storedFileName = fileDetail?.filePath.split("/").pop();

      return {
        id: fileDetail?.id,
        name: fileName,
        fileName: storedFileName,
        // Before an upload exists, show the type name the file is expected to have.
        displayName: storedFileName ?? `${fileName}.gz`,
        category: config.category,
        icon: config.icon,
        status,
        progress,
        progressTitle,
        error,
        size: fileDetail ? formatBytes(fileDetail.fileSize) : "",
        theme: status === "READY" ? "blue" : "orange",
        downloadHref:
          fileDetail?.uploadStatus === "COMPLETED"
            ? uploadedFileDownloadUrl(fileDetail.filePath)
            : undefined,
        details: fileDetail
          ? toFileDetails(fileDetail, { fileType: fileName })
          : undefined,
      };
    });
  }, [versionFiles]);

  const jbrowseTrackFiles = React.useMemo<FileStatus[]>(() => {
    const files: FileDetail[] = versionFiles["jbrowse.track"] || [];

    return files.map((fileDetail) => {
      const { status, progress, progressTitle, error } =
        computeFileStatus(fileDetail);
      const fileName = fileDetail.filePath.split("/").pop() || "jbrowse.track";
      const track = getTrackMetadata(fileDetail);

      const trackName = track.trackName;

      return {
        id: fileDetail.id,
        name: fileName,
        fileName,
        subtitle: trackName && trackName !== fileName ? trackName : undefined,
        subtitleLabel: "Track:",
        category: "",
        icon: "database",
        status,
        progress,
        progressTitle,
        error,
        size: formatBytes(fileDetail.fileSize),
        theme: status === "READY" ? "blue" : "orange",
        downloadHref:
          fileDetail.uploadStatus === "COMPLETED"
            ? uploadedFileDownloadUrl(fileDetail.filePath)
            : undefined,
        details: toFileDetails(fileDetail, {
          fileType: "jbrowse.track",
          trackName,
          category: track.category,
          description: track.description,
          selectInDefaultSession: track.selectInDefaultSession,
          textIndex: track.textIndex,
        }),
      };
    });
  }, [versionFiles]);

  const synonymFiles = React.useMemo<FileStatus[]>(() => {
    const files: FileDetail[] = versionFiles["species.synonym"] || [];

    return files.map((fileDetail) => {
      const { status, progress, progressTitle, error } =
        computeFileStatus(fileDetail);
      const fileName =
        fileDetail.filePath.split("/").pop() || "species.synonym";

      return {
        id: fileDetail.id,
        name: fileName,
        category: "Synonyms",
        icon: "book-open",
        status,
        progress,
        progressTitle,
        error,
        size: formatBytes(fileDetail.fileSize),
        theme: status === "READY" ? "blue" : "orange",
        downloadHref:
          fileDetail.uploadStatus === "COMPLETED"
            ? uploadedFileDownloadUrl(fileDetail.filePath)
            : undefined,
        details: toFileDetails(fileDetail, { fileType: "species.synonym" }),
      };
    });
  }, [versionFiles]);

  const needsPolling =
    data?.data?.status === "PROCESSING" ||
    [...mainFiles, ...jbrowseTrackFiles, ...synonymFiles].some(
      (f) => f.status === "PROCESSING",
    ) ||
    bundleJobs.some((j) => j.status === "PENDING" || j.status === "RUNNING") ||
    bundleUploads.some((upload) => upload.status !== "FAILED");

  React.useEffect(() => {
    if (!needsPolling) return;
    const timer = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [needsPolling, refresh]);

  const [jbrowseTrackUploads, setJBrowseTrackUploads] = React.useState<
    Array<{
      id: string;
      file: File;
      trackName: string;
      category?: string;
      description?: string;
      selectInDefaultSession?: boolean;
      textIndex?: boolean;
    }>
  >([]);

  const [synonymUploads, setSynonymUploads] = React.useState<
    Array<{ id: string; file: File }>
  >([]);

  const [droppedTrackFile, setDroppedTrackFile] = React.useState<File | null>(
    null,
  );
  const [pendingTrackFiles, setPendingTrackFiles] = React.useState<
    File[] | null
  >(null);
  const [collapsedTrackCategories, setCollapsedTrackCategories] =
    React.useState<Set<string>>(() => new Set());
  const tracksSectionId = React.useId();

  const toggleTrackCategory = (categoryKey: string) => {
    setCollapsedTrackCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryKey)) {
        next.delete(categoryKey);
      } else {
        next.add(categoryKey);
      }
      return next;
    });
  };

  const expandTrackCategory = (categoryKey: string) => {
    setCollapsedTrackCategories((prev) => {
      if (!prev.has(categoryKey)) return prev;
      const next = new Set(prev);
      next.delete(categoryKey);
      return next;
    });
  };

  // Track uploads are queued and run one at a time, in the order they were
  // dropped/confirmed, so the backend creates their jobs in that same order.
  function handleAddTrack(
    file: File,
    trackName: string,
    category?: string,
    selectInDefaultSession?: boolean,
    textIndex?: boolean,
    description?: string,
  ) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setJBrowseTrackUploads((prev) => [
      ...prev,
      {
        id,
        file,
        trackName,
        category,
        selectInDefaultSession,
        textIndex,
        description,
      },
    ]);
    expandTrackCategory(trackCategoryKey(category));
  }

  function handleAddSynonym(file: File) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setSynonymUploads((prev) => [{ id, file }, ...prev]);
  }

  function handleTrackFilesDrop(files: File[]) {
    if (files.length > 1) {
      if (files.every(isBundleArchive)) {
        files.forEach((file) => handleAddBundle(file));
        return;
      }
      if (files.every(isGzipFile)) {
        setPendingTrackFiles(files);
        return;
      }
      toastManager.add({
        type: "error",
        title:
          "Drop either bundle archives (.zip/.tar.gz) or gzipped track files (.gz/.gzip), not a mix",
      });
      return;
    }

    const [file] = files;
    if (isBundleArchive(file)) {
      handleAddBundle(file);
      return;
    }
    if (isGzipFile(file)) {
      setDroppedTrackFile(file);
      return;
    }
    toastManager.add({
      type: "error",
      title: "Track files must be .gz/.gzip, or a .zip/.tar.gz bundle archive",
    });
  }

  function handleSynonymFilesDrop(files: File[]) {
    const validFiles: File[] = [];
    for (const file of files) {
      const validationError = validateUploadFile("species.synonym", file);
      if (validationError) {
        toastManager.add({ type: "error", title: validationError });
        continue;
      }
      validFiles.push(file);
    }
    validFiles.forEach((file) => handleAddSynonym(file));
  }

  // The detail endpoint lists an upload row as soon as tus starts it
  // (uploadStatus UPLOADING, which computeFileStatus maps to PAUSED). While
  // this page is uploading the same file, the local card already shows live
  // progress, so hide the server copy until the upload settles to avoid
  // rendering both side by side.
  const pendingTrackNames = new Set(
    jbrowseTrackUploads.map((item) => item.file.name),
  );
  const pendingSynonymNames = new Set(
    synonymUploads.map((item) => item.file.name),
  );
  const visibleTrackFiles = jbrowseTrackFiles.filter(
    (file) => !(file.status === "PAUSED" && pendingTrackNames.has(file.name)),
  );
  const trackGroups = React.useMemo(() => {
    const groups = new Map<string, FileStatus[]>();
    const uncategorized: FileStatus[] = [];
    const collator = new Intl.Collator("en", {
      sensitivity: "base",
      numeric: true,
    });

    for (const track of visibleTrackFiles) {
      const category = track.details?.category?.trim();
      if (!category) {
        uncategorized.push(track);
        continue;
      }
      const files = groups.get(category);
      if (files) {
        files.push(track);
      } else {
        groups.set(category, [track]);
      }
    }

    const byStableTrackOrder = (a: FileStatus, b: FileStatus) => {
      const aName = a.details?.trackName ?? a.fileName ?? a.name;
      const bName = b.details?.trackName ?? b.fileName ?? b.name;
      return (
        collator.compare(aName, bName) ||
        collator.compare(a.id ?? a.name, b.id ?? b.name)
      );
    };

    const grouped = Array.from(groups, ([category, files]) => ({
      category,
      files: files.sort(byStableTrackOrder),
    })).sort((a, b) => collator.compare(a.category, b.category));

    if (uncategorized.length > 0) {
      grouped.push({
        category: "",
        files: uncategorized.sort(byStableTrackOrder),
      });
    }
    return grouped;
  }, [visibleTrackFiles]);
  const visibleSynonymFiles = synonymFiles.filter(
    (file) => !(file.status === "PAUSED" && pendingSynonymNames.has(file.name)),
  );
  const activeTrackUpload = jbrowseTrackUploads[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8" aria-busy={isInitialLoading}>
      {/* Breadcrumb */}
      <nav className="flex items-center text-sm text-slate-400">
        <a href="/admin/versions" className="hover:text-slate-600">
          Data Management
        </a>
        <ChevronRight className="mx-0.5 size-3.5" />
        <a
          href={`/admin/versions/${versionName}`}
          className="hover:text-slate-600"
        >
          Version {versionName}
        </a>
        <ChevronRight className="mx-0.5 size-3.5" />
        {isInitialLoading ? (
          <Skeleton className="h-4 w-32" />
        ) : (
          <span className="font-semibold text-slate-800">{assemblyName}</span>
        )}
      </nav>

      {/* Page title */}
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
        {isInitialLoading ? (
          <Skeleton className="h-9 w-72 max-w-full" />
        ) : (
          assemblyName
        )}
      </h1>

      {loadFailed ? (
        <ErrorState
          message={errorMessage(
            error,
            "The assembly details could not be loaded.",
          )}
          onRetry={refresh}
        />
      ) : (
        <>
          {/* Main required files */}
          <div className="grid gap-4">
            {isInitialLoading
              ? Array.from(
                  { length: Object.keys(MAIN_FILE_CONFIGS).length },
                  (_, index) => <FileCardSkeleton key={`skeleton-${index}`} />,
                )
              : mainFiles.map((file) =>
                  file.name === "genomic.gff" ? (
                    <GffFileCard
                      key={file.name}
                      file={file}
                      versionName={versionName}
                      assemblyId={assemblyId}
                      canReplace
                      onRefresh={refresh}
                    />
                  ) : (
                    <FileCard
                      key={file.name}
                      file={file}
                      versionName={versionName}
                      assemblyId={assemblyId}
                      canReplace
                      onRefresh={refresh}
                    />
                  ),
                )}
          </div>

          <hr className="border-slate-200" />

          {/* JBrowse2 Track Files */}
          <FileDropZone
            enabled={!isInitialLoading}
            onDrop={handleTrackFilesDrop}
            label="Drop track files to upload"
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900">
                  JBrowse2 Track Files
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Visualisation tracks for the JBrowse2 genome browser.
                </p>
              </div>
              <AddJBrowseTrackButton
                disabled={isInitialLoading}
                onConfirm={handleAddTrack}
                onBatchConfirm={handleAddBundle}
              />
            </div>

            <div className="grid gap-4">
              {isInitialLoading ? (
                <div className="grid gap-6" aria-hidden="true">
                  {[0, 1].map((group) => (
                    <section key={group} className="space-y-3">
                      <div className="flex items-center gap-2 px-1">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-4 w-14 rounded-full" />
                      </div>
                      <div className="grid gap-4">
                        <FileCardSkeleton size="sm" />
                        {group === 0 ? <FileCardSkeleton size="sm" /> : null}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <>
                  {/* Track uploads run one at a time in queue order; once the
                      head finishes (or fails) the next one mounts and starts. */}
                  {activeTrackUpload ? (
                    <JBrowseTrackFileCard
                      key={activeTrackUpload.id}
                      file={activeTrackUpload.file}
                      versionName={versionName}
                      assemblyId={assemblyId}
                      trackName={activeTrackUpload.trackName}
                      category={activeTrackUpload.category}
                      description={activeTrackUpload.description}
                      selectInDefaultSession={
                        activeTrackUpload.selectInDefaultSession
                      }
                      textIndex={activeTrackUpload.textIndex}
                      onComplete={() => {
                        setJBrowseTrackUploads((prev) =>
                          prev.filter((u) => u.id !== activeTrackUpload.id),
                        );
                        refresh();
                      }}
                      onError={() => {
                        setJBrowseTrackUploads((prev) =>
                          prev.filter((u) => u.id !== activeTrackUpload.id),
                        );
                      }}
                    />
                  ) : null}

                  {jbrowseTrackUploads.length > 1 ? (
                    <p className="px-1 text-xs text-slate-400">
                      {jbrowseTrackUploads.length - 1} more track{" "}
                      {jbrowseTrackUploads.length - 1 === 1 ? "file" : "files"}{" "}
                      queued
                    </p>
                  ) : null}

                  {trackGroups.length > 0 ? (
                    <div className="grid gap-6">
                      {trackGroups.map((group, index) => {
                        const categoryKey = trackCategoryKey(group.category);
                        const categoryCollapsed =
                          collapsedTrackCategories.has(categoryKey);
                        const categoryContentId = `${tracksSectionId}-category-${index}`;

                        return (
                          <section key={categoryKey} className="space-y-3">
                            <div className="flex items-center gap-2 px-1">
                              <h3 className="text-sm font-semibold text-slate-700">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleTrackCategory(categoryKey)
                                  }
                                  aria-expanded={!categoryCollapsed}
                                  aria-controls={categoryContentId}
                                  className="-m-1 inline-flex items-center gap-1 rounded-md p-1 text-left outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  <ChevronRight
                                    aria-hidden="true"
                                    className={`size-3.5 shrink-0 text-slate-400 transition-transform ${categoryCollapsed ? "" : "rotate-90"}`}
                                  />
                                  {group.category || "No category"}
                                </button>
                              </h3>
                              <span className="whitespace-nowrap rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold leading-none text-slate-600">
                                {group.files.length}{" "}
                                {group.files.length === 1 ? "track" : "tracks"}
                              </span>
                            </div>
                            <div
                              id={categoryContentId}
                              className={
                                categoryCollapsed ? "hidden" : "grid gap-4"
                              }
                            >
                              {group.files.map((track) => (
                                <FileCard
                                  key={track.id}
                                  file={track}
                                  canDelete
                                  onRefresh={refresh}
                                  size="sm"
                                />
                              ))}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  ) : null}

                  {visibleTrackFiles.length === 0 &&
                  jbrowseTrackUploads.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                      No JBrowse2 track files uploaded yet.
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </FileDropZone>

          <hr className="border-slate-200" />

          {/* Synonyms */}
          <FileDropZone
            enabled={!isInitialLoading}
            onDrop={handleSynonymFilesDrop}
            label="Drop synonym files to upload"
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900">
                  Synonyms
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Gene synonym files.
                </p>
              </div>
              <button
                type="button"
                disabled={isInitialLoading}
                className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50"
              >
                <Plus className="size-4" strokeWidth={2.5} />
                Add Synonym File
                <input
                  type="file"
                  accept=".gz,.gzip"
                  disabled={isInitialLoading}
                  className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) handleAddSynonym(selected);
                    e.target.value = "";
                  }}
                />
              </button>
            </div>

            <div className="grid gap-4">
              {isInitialLoading ? (
                <>
                  <FileCardSkeleton size="sm" />
                  <FileCardSkeleton size="sm" />
                </>
              ) : (
                <>
                  {/* In-progress uploads render first, matching the newest-first
                      order the API returns once they complete. */}
                  {synonymUploads.map((item) => (
                    <SynonymFileCard
                      key={item.id}
                      file={item.file}
                      versionName={versionName}
                      assemblyId={assemblyId}
                      species={speciesCode}
                      onComplete={() => {
                        setSynonymUploads((prev) =>
                          prev.filter((u) => u.id !== item.id),
                        );
                        refresh();
                      }}
                    />
                  ))}

                  {visibleSynonymFiles.map((file) => (
                    <FileCard
                      key={file.id}
                      file={file}
                      canDelete
                      onRefresh={refresh}
                      size="sm"
                    />
                  ))}

                  {visibleSynonymFiles.length === 0 &&
                  synonymUploads.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                      No synonym files uploaded yet.
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </FileDropZone>

          {droppedTrackFile ? (
            <SingleJBrowseTrackDialog
              key={`${droppedTrackFile.name}-${droppedTrackFile.lastModified}`}
              open
              initialFile={droppedTrackFile}
              onOpenChange={(open) => {
                if (!open) setDroppedTrackFile(null);
              }}
              onConfirm={handleAddTrack}
            />
          ) : null}

          {pendingTrackFiles ? (
            <BatchTrackDropDialog
              key={pendingTrackFiles
                .map((file) => `${file.name}-${file.size}-${file.lastModified}`)
                .join("|")}
              open
              files={pendingTrackFiles}
              onOpenChange={(open) => {
                if (!open) setPendingTrackFiles(null);
              }}
              onConfirm={(rows) => {
                rows.forEach((row) =>
                  handleAddTrack(
                    row.file,
                    row.trackName,
                    row.category,
                    row.selectInDefaultSession,
                    row.textIndex,
                    row.description,
                  ),
                );
              }}
            />
          ) : null}

          {/* Hidden tus uploaders. Bundle archives never render an inline
              FileCard: from the first byte to extraction they belong to the
              floating panel. */}
          {bundleUploads.map((upload) => (
            <JBrowseTrackBundleUpload
              key={`${upload.id}-${upload.attempt}`}
              file={upload.file}
              versionName={versionName}
              assemblyId={assemblyId}
              resume={upload.attempt > 0}
              onProgress={(progress) =>
                updateBundleUpload(upload.id, { progress })
              }
              onUploaded={(fileId) => {
                updateBundleUpload(upload.id, {
                  fileId,
                  status: "UPLOADED",
                  progress: 100,
                });
                refresh();
              }}
              onFailed={(error) =>
                updateBundleUpload(upload.id, { status: "FAILED", error })
              }
            />
          ))}

          <BundleProcessingPanel
            jobs={bundleJobs}
            uploads={pendingBundleUploads.map((upload) => ({
              id: upload.id,
              name: upload.file.name,
              progress: upload.progress,
              status: upload.status,
              error: upload.error,
            }))}
            onDismissUpload={dismissBundleUpload}
            onRetryUpload={retryBundleUpload}
          />
        </>
      )}
    </div>
  );
}

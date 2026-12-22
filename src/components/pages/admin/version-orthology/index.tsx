import * as React from "react";
import { ChevronRight } from "lucide-react";

import AddOrthologyButton, {
  AddBatchOrthologyButton,
  AddSingleOrthologyButton,
  BatchOrthologyDropDialog,
  SingleOrthologyDialog,
} from "./AddOrthologyButton";
import { OrthologyFileCard } from "./OrthologyFileCard";
import { OrthologyBundleUpload } from "./OrthologyBundleUpload";
import { BundleProcessingPanel } from "../_shared/BundleProcessingPanel";
import { ErrorState, errorMessage } from "../_shared/ErrorState";
import { FileCardSkeleton } from "../_shared/FileCard";
import { isBundleArchive, isGzipFile } from "../_shared/FileCard/validation";
import { FileDropZone } from "../_shared/FileDropZone";
import { POLL_INTERVAL_MS } from "../_shared/polling";
import { useBundleUploads } from "../_shared/useBundleUploads";
import { toastManager } from "@/components/ui/toaster";
import {
  FileCard,
  toFileDetails,
  type FileStatus,
} from "@/components/pages/admin/_shared/FileCard";
import genomicsService, { type FileDetail } from "@/utils/services/genomics";
import useAsyncData from "@/hooks/useAsyncData";
import useService from "@/hooks/useService";
import { formatBytes } from "@/utils/format";
import { uploadedFileDownloadUrl } from "@/utils/url";

function getOrthologyMetadata(fileDetail: FileDetail): {
  order?: number;
  algorithm?: string;
} {
  const payload = fileDetail.jobs?.find(
    (job) => job.type === "ORTHOLOGY.TSV",
  )?.payload;
  const algorithm =
    typeof payload?.algorithm === "string" && payload.algorithm.trim()
      ? payload.algorithm.trim()
      : undefined;
  return {
    order: typeof payload?.order === "number" ? payload.order : undefined,
    algorithm,
  };
}

function computeFileStatus(fileDetail: FileDetail): {
  status: FileStatus["status"];
  progress: number;
  progressTitle: string;
  error: string;
} {
  let status: FileStatus["status"] = "PENDING";
  let progress = 0;
  let progressTitle = "";
  let error = "";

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

export default function VersionOrthology({
  versionName,
}: {
  versionName: string;
}) {
  const { fetchVersionDetail } = useService(genomicsService);

  const [refreshToken, setRefreshToken] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshToken((n) => n + 1), []);

  const { data, error, isInitialLoading } = useAsyncData(
    () => fetchVersionDetail(versionName),
    [versionName, fetchVersionDetail, refreshToken],
  );

  const versionStatus = data?.data.status;
  const loadFailed = Boolean(error) && !data;

  // Keep the empty fallback stable so the hook's job list does not change
  // identity on every render before the first detail response arrives.
  const bundleFiles = React.useMemo(
    () => data?.data.orthologyBundle ?? [],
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
    jobType: "ORTHOLOGY.BUNDLE",
  });

  const orthologyFiles = React.useMemo<FileStatus[]>(() => {
    const files: FileDetail[] = data?.data.orthologyTSV ?? [];

    return files.map((fileDetail) => {
      const { status, progress, progressTitle, error } =
        computeFileStatus(fileDetail);
      const fileName = fileDetail.filePath.split("/").pop() || "orthology.tsv";
      const orthology = getOrthologyMetadata(fileDetail);

      return {
        id: fileDetail.id,
        name: fileName,
        category: "Orthology Mapping",
        icon: "tsv",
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
          fileType: "orthology.tsv",
          order: orthology.order,
          algorithm: orthology.algorithm,
        }),
      };
    });
  }, [data]);

  const [singleUploads, setSingleUploads] = React.useState<
    Array<{
      id: string;
      file: File;
      order?: number;
      algorithm?: string;
    }>
  >([]);

  // A bundle's tus upload is shown inside the floating processing panel, so it
  // is not page content. The empty state therefore only considers the
  // orthology.tsv list and inline single-file uploads.
  const showEmptyState =
    !isInitialLoading &&
    !loadFailed &&
    orthologyFiles.length === 0 &&
    singleUploads.length === 0;

  const [droppedOrthologyFile, setDroppedOrthologyFile] =
    React.useState<File | null>(null);
  const [pendingOrthologyFiles, setPendingOrthologyFiles] = React.useState<
    File[] | null
  >(null);

  function handleAdd(file: File, order: number, algorithm: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setSingleUploads((prev) => [{ id, file, order, algorithm }, ...prev]);
  }

  function handleAddBatch(
    items: Array<{ file: File; order: number; algorithm: string }>,
  ) {
    const batchTime = Date.now();
    setSingleUploads((prev) => [
      ...items.map((item, index) => ({
        id: `${batchTime}-${index}-${Math.random().toString(36).slice(2, 8)}`,
        ...item,
      })),
      ...prev,
    ]);
  }

  function handleOrthologyFilesDrop(files: File[]) {
    if (files.length > 1) {
      if (files.every(isBundleArchive)) {
        files.forEach((file) => handleAddBundle(file));
        return;
      }
      if (files.every(isGzipFile)) {
        setPendingOrthologyFiles(files);
        return;
      }
      toastManager.add({
        type: "error",
        title:
          "Drop either bundle archives (.zip/.tar.gz) or gzipped orthology files (.gz/.gzip), not a mix",
      });
      return;
    }

    const [file] = files;
    if (isBundleArchive(file)) {
      handleAddBundle(file);
      return;
    }
    if (isGzipFile(file)) {
      setDroppedOrthologyFile(file);
      return;
    }
    toastManager.add({
      type: "error",
      title:
        "Orthology files must be .gz/.gzip, or a .zip/.tar.gz bundle archive",
    });
  }

  // The detail endpoint lists an upload row as soon as tus starts it
  // (uploadStatus UPLOADING, which computeFileStatus maps to PAUSED). While
  // this page is uploading the same file, the local card already shows live
  // progress, so hide the server copy until the upload settles to avoid
  // rendering both side by side.
  const pendingOrthologyNames = new Set(
    singleUploads.map((item) => item.file.name),
  );
  const visibleOrthologyFiles = orthologyFiles.filter(
    (file) =>
      !(file.status === "PAUSED" && pendingOrthologyNames.has(file.name)),
  );

  const needsPolling =
    versionStatus === "PROCESSING" ||
    orthologyFiles.some((f) => f.status === "PROCESSING") ||
    bundleJobs.some((j) => j.status === "PENDING" || j.status === "RUNNING") ||
    singleUploads.length > 0 ||
    bundleUploads.some((upload) => upload.status !== "FAILED");

  React.useEffect(() => {
    if (!needsPolling) return;
    const timer = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [needsPolling, refresh]);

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
        <span className="font-semibold text-slate-800">Orthology</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Orthology
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Mapping relationships between homologous genes across different
            species. Shared across every assembly in this version.
          </p>
        </div>
        <AddOrthologyButton
          disabled={isInitialLoading || loadFailed}
          onConfirm={handleAdd}
          onBatchConfirm={handleAddBundle}
        />
      </div>

      {/* Files */}
      <FileDropZone
        enabled={!isInitialLoading && !loadFailed}
        onDrop={handleOrthologyFilesDrop}
        label="Drop orthology files to upload"
        className="grid gap-4"
      >
        {loadFailed ? (
          <ErrorState
            message={errorMessage(
              error,
              "The orthology data could not be loaded.",
            )}
            onRetry={refresh}
          />
        ) : isInitialLoading ? (
          <>
            <FileCardSkeleton size="sm" />
            <FileCardSkeleton size="sm" />
          </>
        ) : (
          <>
            {/* In-progress uploads render first, matching the newest-first
                order the API returns once they complete. */}
            {singleUploads.map((item) => (
              <OrthologyFileCard
                key={item.id}
                file={item.file}
                versionName={versionName}
                order={item.order}
                algorithm={item.algorithm}
                onComplete={() => {
                  setSingleUploads((prev) =>
                    prev.filter((upload) => upload.id !== item.id),
                  );
                  refresh();
                }}
              />
            ))}

            {visibleOrthologyFiles.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                canDelete
                onRefresh={refresh}
                size="sm"
              />
            ))}

            {showEmptyState ? (
              <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  No orthology datasets yet
                </h3>
                <p className="text-sm text-slate-500 mb-6 text-center max-w-md">
                  Upload orthology mapping data for this version. You can add a
                  single dataset or a batch of datasets.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <AddSingleOrthologyButton onConfirm={handleAdd} />
                  <AddBatchOrthologyButton onConfirm={handleAddBundle} />
                </div>
              </div>
            ) : null}
          </>
        )}
      </FileDropZone>

      {droppedOrthologyFile ? (
        <SingleOrthologyDialog
          key={`${droppedOrthologyFile.name}-${droppedOrthologyFile.lastModified}`}
          open
          initialFile={droppedOrthologyFile}
          onOpenChange={(open) => {
            if (!open) setDroppedOrthologyFile(null);
          }}
          onConfirm={handleAdd}
        />
      ) : null}

      {pendingOrthologyFiles ? (
        <BatchOrthologyDropDialog
          key={pendingOrthologyFiles
            .map((file) => `${file.name}-${file.size}-${file.lastModified}`)
            .join("|")}
          open
          files={pendingOrthologyFiles}
          onOpenChange={(open) => {
            if (!open) setPendingOrthologyFiles(null);
          }}
          onConfirm={handleAddBatch}
        />
      ) : null}

      {/* Hidden tus uploaders. Bundle archives never render an inline
          FileCard: from the first byte to extraction they belong to the
          floating panel. */}
      {bundleUploads.map((upload) => (
        <OrthologyBundleUpload
          key={`${upload.id}-${upload.attempt}`}
          file={upload.file}
          versionName={versionName}
          resume={upload.attempt > 0}
          onProgress={(progress) => updateBundleUpload(upload.id, { progress })}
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
    </div>
  );
}

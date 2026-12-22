import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { Tooltip } from "@base-ui/react/tooltip";
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  Braces,
  ChartLine,
  Database,
  Dna,
  Download,
  FileArchive,
  FileText,
  Hash,
  Microscope,
  MoreHorizontal,
  RefreshCw,
  Syringe,
  Table,
  Trash2,
  Upload,
} from "lucide-react";

import { toastManager } from "@/components/ui/toaster";
import { cn } from "@/utils/classname";
import { useFileDrop } from "../useFileDrop";
import { FileDetailsDialog } from "./FileDetailsDialog";
import { ProgressBar } from "./ProgressBar";

export type FileJobDetails = {
  type: string;
  description: string;
  status: string;
  error?: string | null;
};

export type FileDetailsData = {
  fileType?: string;
  uploadStatus?: string;
  createdAt?: string;
  createdBy?: string;
  trackName?: string;
  category?: string;
  selectInDefaultSession?: boolean;
  textIndex?: boolean;
  order?: number;
  algorithm?: string;
  jobs?: FileJobDetails[];
};

export interface FileStatus {
  id?: string;
  /** The file type key; it is what the upload sends, so it must not be changed. */
  name: string;
  /** Stored file name, when it differs from the logical type in `name`. */
  fileName?: string;
  /** What the card shows instead of `name`, e.g. the type with its `.gz` extension. */
  displayName?: string;
  /** Secondary line under the title, e.g. the track's actual file name. */
  subtitle?: string;
  /** Where the stored file can be downloaded from, when it is downloadable. */
  downloadHref?: string;
  /** Show the category as a compact pill next to the subtitle. */
  categoryPill?: boolean;
  /** Full file information shown in the details dialog. */
  details?: FileDetailsData;
  category: string;
  status:
    | "PENDING"
    | "UPLOADING"
    | "PAUSED"
    | "PROCESSING"
    | "READY"
    | "ERROR"
    | "DISABLED";
  progress?: number;
  progressTitle?: string;
  size?: string;
  error?: string;
  icon: string;
  theme?: "orange" | "blue";
}

export const ALLOWED_UPLOAD_FILE_TYPES = new Set([
  "genomic.fna",
  "genomic.gff",
  "rna.fna",
  "cds.fna",
  "protein.faa",
  "dsrna.csv",
  "jbrowse.track",
  "species.synonym",
]);

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  "file-text": FileText,
  hash: Hash,
  microscope: Microscope,
  braces: Braces,
  database: Database,
  "book-open": BookOpen,
  dna: Dna,
  syringe: Syringe,
  "chart-line": ChartLine,
  "arrow-left-right": ArrowLeftRight,
  tsv: Table,
  zip: FileArchive,
};

function FileIcon({ name, className }: { name: string; className?: string }) {
  const Icon = iconMap[name] ?? FileText;
  return <Icon className={className} />;
}

export const FileCardBase = ({
  file,
  isUploading,
  uploadProgress,
  canUpload = false,
  canReplace = false,
  onChooseFile,
  onReplace,
  onFileDrop,
  onDelete,
  isDeleting = false,
  cardSize = "md",
  children,
}: {
  file: FileStatus;
  isUploading: boolean;
  uploadProgress: number;
  canUpload?: boolean;
  /** Show the replace action on a READY card (single-file types only). */
  canReplace?: boolean;
  onChooseFile?: () => void;
  onReplace?: () => void;
  onFileDrop?: (file: File) => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  cardSize?: "sm" | "md";
  children?: React.ReactNode;
}) => {
  const isReady = !isUploading && file.status === "READY";
  const isPending = !isUploading && file.status === "PENDING";
  const isError = !isUploading && file.status === "ERROR";
  const isDisabled = !isUploading && file.status === "DISABLED";
  const isPaused = !isUploading && file.status === "PAUSED";
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  // Only PENDING, PAUSED and ERROR cards expose an upload action. Drop accepts
  // the same files the upload button / picker would.
  const isDropEnabled =
    !!onFileDrop &&
    canUpload &&
    !isUploading &&
    (isPending || isPaused || isError);

  const { isDraggingOver, dropHandlers } = useFileDrop({
    enabled: isDropEnabled,
    onDrop: (files) => {
      if (files.length > 1) {
        toastManager.add({
          type: "error",
          title: "Drop one file at a time",
        });
        return;
      }

      onFileDrop?.(files[0]);
    },
  });

  const effectiveProgress = isUploading ? uploadProgress : file.progress;
  const effectiveProgressTitle = isUploading
    ? "IN TRANSIT"
    : file.progressTitle;

  const effectiveStatus = isUploading ? "UPLOADING" : file.status;

  const canDownload = !!file.downloadHref && !isUploading && !isDisabled;
  const canDelete =
    !!onDelete &&
    !isUploading &&
    !isDisabled &&
    (isReady || isError || isPaused || file.status === "UPLOADING");
  const canViewDetails = Boolean(file.id || file.details);
  const cardTitle = file.displayName ?? file.name;
  const subtitle =
    file.subtitle && file.subtitle !== cardTitle ? file.subtitle : undefined;
  const canReplaceAction = isReady && canReplace && !!onReplace;

  const actionsMenu =
    canViewDetails || canDownload || canReplaceAction || canDelete ? (
      <Menu.Root open={menuOpen} onOpenChange={(open) => setMenuOpen(open)}>
        <Menu.Trigger
          type="button"
          aria-label="File actions"
          title="File actions"
          className={cn(
            "flex size-7 shrink-0 items-center justify-center text-slate-400 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:text-slate-700",
            cardSize === "md"
              ? "rounded-full border border-slate-200 bg-white shadow-sm hover:bg-slate-50 hover:text-slate-700 data-[popup-open]:bg-slate-50"
              : "rounded-lg hover:bg-slate-100 hover:text-slate-700 data-[popup-open]:bg-slate-100",
          )}
        >
          <MoreHorizontal className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            align="end"
            sideOffset={2}
            className="z-50 outline-none"
          >
            <Menu.Popup className="min-w-44 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
              {canViewDetails ? (
                <Menu.Item
                  onClick={() => setDetailsOpen(true)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 outline-none data-[highlighted]:bg-muted"
                >
                  <FileText className="size-4" />
                  View details
                </Menu.Item>
              ) : null}
              {canDownload ? (
                <Menu.LinkItem
                  href={file.downloadHref}
                  download
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 outline-none data-[highlighted]:bg-muted"
                >
                  <Download className="size-4" />
                  Download
                </Menu.LinkItem>
              ) : null}
              {canReplaceAction ? (
                <>
                  {canViewDetails || canDownload ? (
                    <div className="my-1 h-px bg-slate-100" />
                  ) : null}
                  <Menu.Item
                    onClick={onReplace}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 outline-none data-[highlighted]:bg-muted"
                  >
                    <RefreshCw className="size-4" />
                    Replace file
                  </Menu.Item>
                </>
              ) : null}
              {canDelete ? (
                <>
                  {canViewDetails || canDownload || canReplaceAction ? (
                    <div className="my-1 h-px bg-slate-100" />
                  ) : null}
                  <Menu.Item
                    onClick={onDelete}
                    disabled={isDeleting}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 outline-none data-[highlighted]:bg-red-50 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <Trash2 className="size-4" />
                    {isDeleting ? "Deleting…" : "Delete"}
                  </Menu.Item>
                </>
              ) : null}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    ) : null;

  return (
    <div
      {...dropHandlers}
      className={cn(
        "group relative flex items-center border border-slate-200 bg-white transition-[box-shadow,border-color,background-color] hover:shadow-sm",
        cardSize === "sm" ? "gap-4 rounded-lg p-4" : "gap-5 rounded-xl p-5",
        isError && "border-red-100 bg-red-50/30",
        isDropEnabled &&
          isDraggingOver &&
          "border-blue-400 bg-blue-50/40 ring-2 ring-blue-100",
      )}
    >
      {children}

      {/* Round icon */}
      <div
        className={cn(
          "flex shrink-0 items-center justify-center",
          cardSize === "sm" ? "size-9 rounded-lg" : "size-11 rounded-full",
          isReady
            ? "bg-blue-50 text-blue-600"
            : isUploading || isPending || isPaused || isDisabled
              ? "bg-slate-100 text-slate-400"
              : isError
                ? "bg-red-100 text-red-500"
                : "bg-orange-50 text-orange-500",
        )}
      >
        <FileIcon
          name={file.icon}
          className={cardSize === "sm" ? "size-4" : "size-5"}
        />
      </div>

      {/* File info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3
            className={cn(
              "truncate font-bold text-slate-900",
              cardSize === "sm" && "text-sm",
            )}
            title={cardTitle}
          >
            {cardTitle}
          </h3>
          {file.size && !isUploading && (
            <span
              className={cn(
                "shrink-0 text-slate-400",
                cardSize === "sm" ? "text-xs" : "text-sm",
              )}
            >
              {file.size}
            </span>
          )}
          {isError && file.error && (
            <Tooltip.Provider>
              <Tooltip.Root>
                <Tooltip.Trigger
                  type="button"
                  aria-label="Upload error"
                  className="relative shrink-0 cursor-help self-center text-red-500"
                >
                  <AlertCircle
                    className={cardSize === "sm" ? "size-3.5" : "size-4"}
                  />
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner
                    side="top"
                    sideOffset={6}
                    className="z-50"
                  >
                    <Tooltip.Popup className="max-w-xs break-words rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-md outline-none">
                      {file.error}
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            </Tooltip.Provider>
          )}
        </div>
        {subtitle || (file.categoryPill && file.category) ? (
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            {subtitle ? (
              file.categoryPill ? (
                <span className="flex min-w-0 items-center gap-1">
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Track:
                  </span>
                  <span
                    className={cn(
                      "truncate text-slate-500",
                      cardSize === "sm" ? "text-xs" : "text-sm",
                    )}
                    title={subtitle}
                  >
                    {subtitle}
                  </span>
                </span>
              ) : (
                <span
                  className={cn(
                    "truncate text-slate-500",
                    cardSize === "sm" ? "text-xs" : "text-sm",
                  )}
                  title={subtitle}
                >
                  {subtitle}
                </span>
              )
            ) : null}
            {file.categoryPill && file.category ? (
              <span
                className="max-w-[50%] shrink-0 truncate rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500"
                title={`Category: ${file.category}`}
              >
                <span className="font-medium text-slate-400">Category:</span>{" "}
                <span className="uppercase">{file.category}</span>
              </span>
            ) : null}
          </div>
        ) : file.category ? (
          <p
            className={cn(
              "mt-0.5 truncate font-bold uppercase tracking-widest text-slate-400",
              cardSize === "sm" ? "text-[10px]" : "text-xs",
            )}
            title={file.category}
          >
            {file.category}
          </p>
        ) : null}
      </div>

      {/* Progress / action area */}
      <div
        className={cn(
          "flex w-1/2 items-center",
          cardSize === "sm" ? "gap-3" : "gap-4",
        )}
      >
        {isUploading ? (
          <ProgressBar
            progress={effectiveProgress ?? 0}
            title={effectiveProgressTitle || ""}
            theme="gray"
            showComplete={isReady}
            size={cardSize}
          />
        ) : isError && canUpload ? (
          <button
            onClick={onChooseFile}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-red-200 py-2 text-xs font-bold tracking-widest text-red-600 transition-all hover:border-red-300 hover:bg-red-50"
          >
            <RefreshCw className="size-4" />
            RE-UPLOAD
          </button>
        ) : isPaused && canUpload ? (
          <button
            onClick={onChooseFile}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-orange-200 py-2 text-xs font-bold tracking-widest text-orange-700 transition-all hover:border-orange-300 hover:bg-orange-50"
          >
            <Upload className="size-4" />
            RESUME UPLOAD
          </button>
        ) : isDisabled ? (
          <div className="ml-auto flex w-32 shrink-0 justify-end">
            <span className="rounded-sm bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-400">
              DISABLED
            </span>
          </div>
        ) : !isPending && effectiveProgress !== undefined ? (
          <ProgressBar
            progress={effectiveProgress}
            title={effectiveProgressTitle || ""}
            theme={isError ? "red" : isPaused ? "gray" : file.theme}
            showComplete={isReady}
            showError={isError}
            size={cardSize}
          />
        ) : isPending && canUpload ? (
          <button
            onClick={onChooseFile}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2 text-xs font-bold tracking-widest text-slate-400 transition-all hover:border-slate-300 hover:bg-slate-50"
          >
            <Upload className="size-4" />
            CHOOSE FILE
          </button>
        ) : null}

        {/* Small cards always reserve a single icon slot for the actions menu
            so the progress bar keeps the same width across every state —
            including while uploading, before the file is listed. */}
        {cardSize === "sm" ? (
          <div className="flex w-8 shrink-0 items-center justify-end">
            {actionsMenu}
          </div>
        ) : (
          !isDisabled && (
            <div className="flex w-32 shrink-0 items-center justify-end">
              <span
                className={cn(
                  "rounded-sm px-4 py-1 text-xs font-bold whitespace-nowrap uppercase tracking-widest",
                  isReady
                    ? "bg-blue-700 text-white"
                    : isPending || isPaused
                      ? "bg-slate-100 text-slate-400"
                      : isError
                        ? "bg-red-100 text-red-600"
                        : "bg-orange-100 text-orange-600",
                )}
              >
                {effectiveStatus}
              </span>
            </div>
          )
        )}
      </div>
      {cardSize === "md" && !isDisabled && actionsMenu ? (
        <div
          className={cn(
            "absolute -right-2 -top-2 z-10 transition-opacity",
            menuOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 max-md:pointer-events-auto max-md:opacity-100",
          )}
        >
          {actionsMenu}
        </div>
      ) : null}
      {canViewDetails ? (
        <FileDetailsDialog
          file={file}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
        />
      ) : null}
    </div>
  );
};

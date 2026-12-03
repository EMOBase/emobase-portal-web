import { useRef, useState } from "react";

import useService from "@/hooks/useService";
import useUpload from "@/hooks/useUpload";
import genomicsService from "@/utils/services/genomics";
import { toastManager } from "@/components/ui/toaster";
import { ALLOWED_UPLOAD_FILE_TYPES, FileCardBase } from "./FileCardBase";
import type { FileStatus } from "./FileCardBase";
import ReplaceFileDialog from "./ReplaceFileDialog";

export const FileCard = ({
  file,
  versionName,
  assemblyId,
  canDelete,
  canReplace = false,
  onRefresh,
  size = "md",
}: {
  file: FileStatus;
  versionName?: string;
  assemblyId?: string | number;
  canDelete?: boolean;
  /** Offer the replace action on a READY single-file card. */
  canReplace?: boolean;
  onRefresh?: () => void;
  size?: "sm" | "md";
}) => {
  const { deleteUploadFile } = useService(genomicsService);
  const { upload, progress: uploadProgress, isUploading } = useUpload();
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canUpload = !!versionName && assemblyId !== undefined;

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const resetInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadFile = async (selectedFile: File) => {
    if (!canUpload) return;

    try {
      await upload({
        file: selectedFile,
        version: versionName as string,
        assembly: assemblyId as string | number,
        fileType: file.name,
        shouldResume: file.status === "PAUSED",
      });
      toastManager.add({
        type: "success",
        title: `Uploaded ${selectedFile.name}`,
      });
      onRefresh?.();
    } catch (error) {
      console.error("Upload failed:", error);
      toastManager.add({
        type: "error",
        title: `Failed to upload ${selectedFile.name}`,
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      resetInput();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (!ALLOWED_UPLOAD_FILE_TYPES.has(file.name)) {
      toastManager.add({
        type: "error",
        title: `Unsupported upload type: ${file.name}`,
      });
      resetInput();
      return;
    }

    if (!/\.(gz|gzip)$/i.test(selectedFile.name)) {
      toastManager.add({
        type: "error",
        title: "Only .gz or .gzip files are accepted",
      });
      resetInput();
      return;
    }

    if (!canUpload) return;

    // Replacing an existing single-file upload asks first: the backend
    // deletes the current file as soon as the new upload completes.
    if (file.status === "READY") {
      setPendingFile(selectedFile);
      return;
    }

    void uploadFile(selectedFile);
  };

  const handleReplaceConfirm = async () => {
    const selectedFile = pendingFile;
    if (!selectedFile) return;
    setPendingFile(null);
    await uploadFile(selectedFile);
  };

  const handleReplaceCancel = () => {
    setPendingFile(null);
    resetInput();
  };

  const handleDelete = async () => {
    if (!file.id) return;

    setIsDeleting(true);

    try {
      await deleteUploadFile(file.id);
      toastManager.add({ type: "success", title: "File deletion initiated" });
      onRefresh?.();
    } catch (error: any) {
      console.error("Delete failed:", error);
      toastManager.add({
        type: "error",
        title: error?.message || "Failed to delete file",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <FileCardBase
      file={file}
      isUploading={isUploading}
      uploadProgress={uploadProgress}
      canUpload={canUpload}
      canReplace={canReplace}
      onChooseFile={handleChooseFile}
      onReplace={canReplace ? handleChooseFile : undefined}
      onDelete={canDelete && file.id ? handleDelete : undefined}
      isDeleting={isDeleting}
      cardSize={size}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".gz,.gzip"
        onChange={handleFileChange}
      />
      <ReplaceFileDialog
        open={pendingFile !== null}
        currentName={file.fileName}
        newName={pendingFile?.name ?? ""}
        fileType={file.name}
        onConfirm={handleReplaceConfirm}
        onCancel={handleReplaceCancel}
      />
    </FileCardBase>
  );
};

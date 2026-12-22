import { useRef, useState } from "react";

import useService from "@/hooks/useService";
import useUpload from "@/hooks/useUpload";
import genomicsService from "@/utils/services/genomics";
import { toastManager } from "@/components/ui/toaster";
import { FileCardBase } from "@/components/pages/admin/_shared/FileCard/FileCardBase";
import type { FileStatus } from "@/components/pages/admin/_shared/FileCard/FileCardBase";
import { validateUploadFile } from "@/components/pages/admin/_shared/FileCard/validation";
import GffUpload, { type GffMappingConfirmData } from "../GffUpload";

export const GffFileCard = ({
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
  canReplace?: boolean;
  onRefresh?: () => void;
  size?: "sm" | "md";
}) => {
  const { deleteUploadFile } = useService(genomicsService);
  const { upload, progress: uploadProgress, isUploading } = useUpload();
  const [isDeleting, setIsDeleting] = useState(false);
  const [gffFileToUpload, setGffFileToUpload] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canUpload = !!versionName && assemblyId !== undefined;

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const stageSelectedFile = (selectedFile: File) => {
    const validationError = validateUploadFile(file.name, selectedFile);
    if (validationError) {
      toastManager.add({
        type: "error",
        title: validationError,
      });
      return;
    }

    if (!canUpload || isUploading) return;

    setGffFileToUpload(selectedFile);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    stageSelectedFile(selectedFile);
    event.target.value = "";
  };

  const handleGffMappingConfirm = async (
    mappingData: GffMappingConfirmData,
  ) => {
    if (!gffFileToUpload || !canUpload) return;

    try {
      await upload({
        file: gffFileToUpload,
        version: versionName as string,
        assembly: assemblyId as string | number,
        fileType: file.name,
        geneIDKey: mappingData.geneIDKey,
        trimPrefixChars: mappingData.trimPrefixChars,
        trimSuffixChars: mappingData.trimSuffixChars,
        oldGeneIDKeys: mappingData.oldGeneIDKeys.join(","),
        shouldResume: file.status === "PAUSED",
      });
      toastManager.add({
        type: "success",
        title: `Uploaded ${gffFileToUpload.name}`,
      });
      onRefresh?.();
    } catch (error) {
      console.error("GFF Upload failed:", error);
      toastManager.add({
        type: "error",
        title: `Failed to upload ${gffFileToUpload.name}`,
      });
    } finally {
      setGffFileToUpload(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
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
      onFileDrop={stageSelectedFile}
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
      <GffUpload
        file={gffFileToUpload}
        isOpen={gffFileToUpload !== null}
        isReplacing={file.status === "READY"}
        currentFileName={file.fileName}
        newFileName={gffFileToUpload?.name}
        onConfirm={handleGffMappingConfirm}
        onClose={() => {
          setGffFileToUpload(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }}
        onUploadDifferentFile={() => {
          setGffFileToUpload(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
            fileInputRef.current.click();
          }
        }}
      />
    </FileCardBase>
  );
};

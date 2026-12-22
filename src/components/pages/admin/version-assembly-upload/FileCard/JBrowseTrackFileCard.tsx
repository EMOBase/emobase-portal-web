import { FileListItem } from "@/components/pages/admin/_shared/FileCard";

export const JBrowseTrackFileCard = ({
  file,
  versionName,
  assemblyId,
  trackName,
  category,
  selectInDefaultSession,
  textIndex,
  onComplete,
  onError,
  size = "sm",
}: {
  file: File;
  versionName: string;
  assemblyId: string | number;
  trackName: string;
  category?: string;
  selectInDefaultSession?: boolean;
  textIndex?: boolean;
  onComplete: () => void;
  onError?: (error: unknown) => void;
  size?: "sm" | "md";
}) => (
  <FileListItem
    file={file}
    uploadArgs={{
      version: versionName,
      assembly: assemblyId,
      fileType: "jbrowse.track",
      trackName,
      category,
      selectInDefaultSession,
      textIndex,
    }}
    category={category ?? ""}
    categoryPill
    icon="database"
    subtitle={trackName}
    onComplete={onComplete}
    onError={onError}
    size={size}
  />
);

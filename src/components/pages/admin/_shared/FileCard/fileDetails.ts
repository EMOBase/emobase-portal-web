import type { FileDetail } from "@/utils/services/genomics";
import type { FileDetailsData } from "./FileCardBase";

/** Map the API FileDetail fields into the details dialog's display model. */
export function toFileDetails(
  fileDetail: FileDetail,
  extra: Partial<FileDetailsData> = {},
): FileDetailsData {
  return {
    uploadStatus: fileDetail.uploadStatus,
    createdAt: fileDetail.createdAt,
    createdBy: fileDetail.createdBy,
    jobs: (fileDetail.jobs ?? []).map((job) => ({
      type: job.type,
      description: job.description,
      status: job.status,
      error: job.error,
    })),
    ...extra,
  };
}

import type { FileDetail } from "@/utils/services/genomics";

type TrackMetadata = {
  trackName?: string;
  category?: string;
  description?: string;
  selectInDefaultSession?: boolean;
  textIndex?: boolean;
};

type TrackJobPayload = {
  track_name?: unknown;
  category?: unknown;
  description?: unknown;
  select_in_default_session?: unknown;
  text_index?: unknown;
};

const nonEmptyString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const optionalBoolean = (value: unknown): boolean | undefined => {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

/**
 * Track metadata lives in the JBROWSE.TRACK job payload until the API exposes
 * it on FileDetail directly. Read it in one place so that swap stays local.
 */
export function getTrackMetadata(
  file: Pick<FileDetail, "jobs">,
): TrackMetadata {
  const payload = file.jobs?.find((job) => job.type === "JBROWSE.TRACK")
    ?.payload as TrackJobPayload | undefined;

  return {
    trackName: nonEmptyString(payload?.track_name),
    category: nonEmptyString(payload?.category),
    description: nonEmptyString(payload?.description),
    selectInDefaultSession: optionalBoolean(payload?.select_in_default_session),
    textIndex: optionalBoolean(payload?.text_index),
  };
}

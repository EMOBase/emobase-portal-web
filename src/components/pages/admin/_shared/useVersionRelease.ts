import * as React from "react";

import { POLL_INTERVAL_MS } from "./polling";
import { toastManager } from "@/components/ui/toaster";
import useService from "@/hooks/useService";
import genomicsService, {
  type FileJobSummary,
} from "@/utils/services/genomics";

// Jobs a release enqueues: the BLAST setup/remove jobs for every assembly.
// Ordinary upload jobs must never make the release banner appear.
export const RELEASE_JOB_TYPES: string[] = [
  "GENOMIC.FNA:SETUP_BLAST",
  "PROTEIN.FAA:SETUP_BLAST",
  "RNA.FNA:SETUP_BLAST",
  "GENOMIC.FNA:REMOVE_BLAST",
  "PROTEIN.FAA:REMOVE_BLAST",
  "RNA.FNA:REMOVE_BLAST",
];

const RELEASE_JOB_TYPE_SET = new Set(RELEASE_JOB_TYPES);

const isReleaseJob = (job: FileJobSummary) =>
  RELEASE_JOB_TYPE_SET.has(job.type);
const isActiveJob = (job: FileJobSummary) =>
  job.status === "PENDING" || job.status === "RUNNING";

/**
 * Release/sync feedback derived from the jobs the release enqueued.
 *
 * Version status PROCESSING is not used: it is true for ordinary file uploads
 * too. The long-running state comes from BLAST release jobs only, so it
 * survives a page reload and never labels an upload as a release.
 *
 * There is one release endpoint and one action; whether it reads as "Set as
 * Default" or "Sync" comes from isDefault. A release flips isDefault from
 * false to true, so the value at the start of the action is captured for the
 * start/finish wording.
 */
export function useVersionRelease(
  versionName: string,
  {
    isDefault = false,
    onSettled,
  }: { isDefault?: boolean; onSettled?: () => void } = {},
) {
  const { fetchJobs, releaseVersion } = useService(genomicsService);
  const [submitting, setSubmitting] = React.useState(false);
  const [activeJobs, setActiveJobs] = React.useState<FileJobSummary[]>([]);

  const submittedJobIDs = React.useRef<Set<number>>(new Set());
  const wasActive = React.useRef(false);
  const failureNotified = React.useRef(false);
  const isDefaultRef = React.useRef(isDefault);
  // Frozen when the action starts so a release's promotion to default does not
  // turn its "now the default" toast into "synced". While no action is in
  // flight it tracks isDefault, which keeps a reload mid-release correct.
  const startedAsDefault = React.useRef(isDefault);
  const actionInFlight = React.useRef(false);
  isDefaultRef.current = isDefault;
  if (!actionInFlight.current) {
    startedAsDefault.current = isDefault;
  }
  const onSettledRef = React.useRef(onSettled);
  onSettledRef.current = onSettled;

  const applyJobs = React.useCallback(
    (jobs: FileJobSummary[]) => {
      const releaseJobs = jobs.filter(isReleaseJob);
      const active = releaseJobs.filter(isActiveJob);
      setActiveJobs(active);

      if (active.length > 0) {
        wasActive.current = true;
        failureNotified.current = false;
        return;
      }

      const failed = releaseJobs.find(
        (job) => submittedJobIDs.current.has(job.id) && job.status === "FAILED",
      );
      if (failed && !failureNotified.current) {
        failureNotified.current = true;
        toastManager.add({
          type: "error",
          title: `Failed to ${startedAsDefault.current ? "sync" : "release"} ${versionName}`,
          description: failed.error || failed.description,
        });
        submittedJobIDs.current.clear();
        wasActive.current = false;
        actionInFlight.current = false;
        onSettledRef.current?.();
        return;
      }

      if (wasActive.current) {
        wasActive.current = false;
        actionInFlight.current = false;
        submittedJobIDs.current.clear();
        toastManager.add({
          type: "success",
          title: startedAsDefault.current
            ? `Version ${versionName} synced`
            : `Version ${versionName} is now the default`,
        });
        onSettledRef.current?.();
        return;
      }

      // The release returned no jobs and none are active (e.g. everything was
      // already in flight and finished before the first fetch). Do not leave
      // the button stuck in "Releasing…" forever.
      if (actionInFlight.current) {
        actionInFlight.current = false;
        submittedJobIDs.current.clear();
        onSettledRef.current?.();
      }
    },
    [versionName],
  );

  // Poll only while a release is being submitted or its jobs are active. An
  // idle page fetches once and then stays quiet; a reload mid-release fetches
  // once, sees the active jobs, and resumes polling.
  const shouldPoll = submitting || activeJobs.length > 0;
  React.useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const response = await fetchJobs(versionName, RELEASE_JOB_TYPES);
        if (!cancelled) applyJobs(response.data);
      } catch {
        // A transient poll error is not worth a toast; the next tick retries.
      }
    };
    void tick();
    const timer = shouldPoll
      ? window.setInterval(tick, POLL_INTERVAL_MS)
      : null;
    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [versionName, fetchJobs, applyJobs, shouldPoll]);

  const release = React.useCallback(async () => {
    startedAsDefault.current = isDefaultRef.current;
    actionInFlight.current = true;
    setSubmitting(true);
    try {
      const response = await releaseVersion(versionName);
      const jobs = response.data.jobs ?? [];
      submittedJobIDs.current = new Set(jobs.map((job) => job.id));
      failureNotified.current = false;
      if (jobs.length > 0) {
        wasActive.current = true;
        setActiveJobs(jobs.filter(isActiveJob));
      }
      toastManager.add({
        type: "success",
        title: startedAsDefault.current
          ? `Sync started for ${versionName}`
          : `Release started for ${versionName}`,
        description: "Rebuilding BLAST databases and promoting default views.",
      });
      // Pick up the enqueued jobs immediately; the poll takes over after.
      const latest = await fetchJobs(versionName, RELEASE_JOB_TYPES);
      applyJobs(latest.data);
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to ${startedAsDefault.current ? "sync" : "release"} ${versionName}`,
        description: err instanceof Error ? err.message : undefined,
      });
      actionInFlight.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [versionName, releaseVersion, fetchJobs, applyJobs]);

  return {
    submitting,
    release,
    activeJobs,
    /** True while the POST is in flight or release jobs are still active. */
    busy: submitting || activeJobs.length > 0,
  };
}

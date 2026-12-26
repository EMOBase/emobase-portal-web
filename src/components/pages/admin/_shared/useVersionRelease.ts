import * as React from "react";

import { toastManager } from "@/components/ui/toaster";
import useService from "@/hooks/useService";
import genomicsService from "@/utils/services/genomics";

/**
 * Setting a version as default is immediate: all per-file BLAST and JBrowse2
 * side effects happen on upload/processing, not on release.
 */
export function useVersionRelease(
  versionName: string,
  { onSettled }: { onSettled?: () => void } = {},
) {
  const { releaseVersion } = useService(genomicsService);
  const [submitting, setSubmitting] = React.useState(false);

  const onSettledRef = React.useRef(onSettled);
  onSettledRef.current = onSettled;

  const release = React.useCallback(async () => {
    setSubmitting(true);
    try {
      await releaseVersion(versionName);
      toastManager.add({
        type: "success",
        title: `Version ${versionName} is now the default`,
      });
      onSettledRef.current?.();
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to release ${versionName}`,
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  }, [versionName, releaseVersion]);

  return {
    submitting,
    release,
    busy: submitting,
  };
}

import * as React from "react";

import { toastManager } from "@/components/ui/toaster";
import useService from "@/hooks/useService";
import genomicsService from "@/utils/services/genomics";

/**
 * Setting a version as default is immediate: all per-file BLAST and JBrowse2
 * side effects now happen on upload/processing, not on release.
 *
 * Whether the action reads as "Set as Default" or "Sync" comes from isDefault.
 */
export function useVersionRelease(
  versionName: string,
  {
    isDefault = false,
    onSettled,
  }: { isDefault?: boolean; onSettled?: () => void } = {},
) {
  const { releaseVersion } = useService(genomicsService);
  const [submitting, setSubmitting] = React.useState(false);

  const isDefaultRef = React.useRef(isDefault);
  isDefaultRef.current = isDefault;
  const onSettledRef = React.useRef(onSettled);
  onSettledRef.current = onSettled;

  const release = React.useCallback(async () => {
    const startedAsDefault = isDefaultRef.current;
    setSubmitting(true);
    try {
      await releaseVersion(versionName);
      toastManager.add({
        type: "success",
        title: startedAsDefault
          ? `Version ${versionName} synced`
          : `Version ${versionName} is now the default`,
      });
      onSettledRef.current?.();
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to ${startedAsDefault ? "sync" : "release"} ${versionName}`,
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

import { useEffect, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getCookie, setCookie, VERSION_COOKIE_NAME } from "@/utils/cookie";
import genomicsService, { type VersionItem } from "@/utils/services/genomics";

const getDefaultVersion = (versions: VersionItem[]) =>
  versions.find((version) => version.isDefault)?.name ?? versions[0]?.name;

/**
 * The portal's saved preference selector. A URL `version` parameter is not
 * read here because it is a temporary viewing override, not a selection.
 */
export default function VersionSelector() {
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { fetchPublicVersions } = genomicsService();
        const fetchedVersions = await fetchPublicVersions();
        if (cancelled) return;
        setVersions(fetchedVersions);

        const cookieVersion = getCookie(VERSION_COOKIE_NAME);
        const selected = fetchedVersions.some((v) => v.name === cookieVersion)
          ? (cookieVersion as string)
          : getDefaultVersion(fetchedVersions);
        setSelectedVersion(selected);
      } catch {
        if (!cancelled) setVersions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectVersion = (version: string) => {
    setCookie(VERSION_COOKIE_NAME, version);
    // Choosing a version is explicit, so stop viewing any shared-link
    // override and render the current page with the newly selected version.
    const url = new URL(window.location.href);
    url.searchParams.delete("version");
    window.location.assign(`${url.pathname}${url.search}${url.hash}`);
  };

  if (loading) {
    return (
      <div role="status" aria-label="Loading versions">
        <Skeleton className="h-8 w-32 rounded-(--radius-control)" />
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <button
        type="button"
        disabled
        aria-label="No versions available"
        className="flex h-8 min-w-32 items-center rounded-(--radius-control) border border-input bg-slate-50 px-2.5 text-xs text-slate-400 disabled:cursor-not-allowed"
      >
        No versions
      </button>
    );
  }

  return (
    <Select
      value={selectedVersion}
      onValueChange={(version) => {
        if (version) selectVersion(version);
      }}
    >
      <SelectTrigger size="sm" className="min-w-32 bg-slate-50 text-xs">
        <SelectValue placeholder="Select version" />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} sideOffset={4}>
        {versions.map((version) => (
          <SelectItem
            key={version.id}
            value={version.name}
            className="rounded-sm py-1 pl-2 pr-6 text-xs"
          >
            {version.name}
            {version.isDefault ? " (default)" : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

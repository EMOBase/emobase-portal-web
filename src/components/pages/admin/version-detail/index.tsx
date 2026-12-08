import * as React from "react";
import { ArrowRight, ChevronRight, Loader2 } from "lucide-react";

import AddAssemblyCard from "./AddAssemblyCard";
import AssemblyCard from "./AssemblyCard";
import VersionActionButton from "./VersionActionButton";
import type { AssemblyFormValues } from "./AssemblyFormModal";
import { toastManager } from "@/components/ui/toaster";
import { useVersionRelease } from "@/components/pages/admin/_shared/useVersionRelease";
import genomicsService from "@/utils/services/genomics";
import type { AssemblyVersionDetail } from "@/utils/services/genomics";
import { assemblyImageUrl } from "@/utils/url";
import { formatBytes } from "@/utils/format";
import useAsyncData from "@/hooks/useAsyncData";
import useService from "@/hooks/useService";

type VersionDetailProps = {
  versionName: string;
};

// Total size of an assembly, summed from all of its own uploaded files.
// orthology.tsv is intentionally excluded — it is shared across every assembly
// in a version rather than owned by one.
function assemblySize(files: AssemblyVersionDetail["files"]): number {
  const singleFiles = [
    files["genomic.fna"],
    files["genomic.gff"],
    files["rna.fna"],
    files["cds.fna"],
    files["protein.faa"],
    files["dsrna.csv"],
  ];
  const fileLists = [files["jbrowse.track"], files["species.synonym"]];

  return (
    singleFiles.reduce((sum, file) => sum + (file?.fileSize ?? 0), 0) +
    fileLists.reduce(
      (sum, list) =>
        sum + (list ?? []).reduce((inner, file) => inner + file.fileSize, 0),
      0,
    )
  );
}

export default function VersionDetail({ versionName }: VersionDetailProps) {
  const {
    fetchVersionDetail,
    deleteAssemblyVersion,
    updateAssemblyVersion,
    setAssemblyVersionImage,
    deleteAssemblyVersionImage,
  } = useService(genomicsService);

  const [refreshKey, setRefreshKey] = React.useState(0);

  const { data } = useAsyncData(
    () => fetchVersionDetail(versionName),
    [versionName, refreshKey, fetchVersionDetail],
  );

  const versionData = data?.data;
  const assemblies = versionData?.assemblies ?? [];

  const { submitting, release, activeJobs, activeKind } = useVersionRelease(
    versionName,
    {
      isDefault: versionData?.isDefault,
      onSettled: () => setRefreshKey((prev) => prev + 1),
    },
  );

  // Release/sync is derived from the release job rows, not from the version
  // PROCESSING status (uploads set that too). On reload activeKind is unknown,
  // so fall back to whether this version is the default one.
  const busyKind =
    submitting ??
    activeKind ??
    (activeJobs.length > 0
      ? versionData?.isDefault
        ? "sync"
        : "release"
      : null);
  const releaseInProgress = submitting !== null || activeJobs.length > 0;

  function handleAction(kind: "release" | "sync") {
    void release(kind);
  }

  async function handleUpdateAssembly(
    assembly: AssemblyVersionDetail,
    values: AssemblyFormValues,
  ) {
    try {
      await updateAssemblyVersion(versionName, assembly.id, {
        infoUrl: values.infoUrl,
      });
      setRefreshKey((prev) => prev + 1);
      toastManager.add({
        type: "success",
        title: `Updated assembly ${assembly.name}`,
      });
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to update assembly ${assembly.name}`,
        description: err instanceof Error ? err.message : undefined,
      });
      throw err;
    }
  }

  async function handleUploadAssemblyImage(
    assembly: AssemblyVersionDetail,
    file: File,
  ) {
    try {
      await setAssemblyVersionImage(versionName, assembly.id, file);
      setRefreshKey((prev) => prev + 1);
      toastManager.add({
        type: "success",
        title: `Updated image for ${assembly.name}`,
      });
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to upload image for ${assembly.name}`,
        description: err instanceof Error ? err.message : undefined,
      });
      throw err;
    }
  }

  async function handleRemoveAssemblyImage(assembly: AssemblyVersionDetail) {
    try {
      await deleteAssemblyVersionImage(versionName, assembly.id);
      setRefreshKey((prev) => prev + 1);
      toastManager.add({
        type: "success",
        title: `Removed image for ${assembly.name}`,
      });
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to remove image for ${assembly.name}`,
        description: err instanceof Error ? err.message : undefined,
      });
      throw err;
    }
  }

  async function handleDeleteAssembly(assembly: AssemblyVersionDetail) {
    try {
      await deleteAssemblyVersion(versionName, assembly.id);
      setRefreshKey((prev) => prev + 1);
      toastManager.add({
        type: "success",
        title: `Deleted assembly ${assembly.name}`,
      });
    } catch (err) {
      toastManager.add({
        type: "error",
        title: `Failed to delete assembly ${assembly.name}`,
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <nav className="mb-5 flex items-center text-sm text-slate-400">
        <a href="/admin/versions" className="hover:text-slate-600">
          Data Management
        </a>
        <ChevronRight className="mx-0.5 size-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">
          Version {versionName}
        </span>
      </nav>

      <div className="mb-8 flex items-start justify-between gap-6">
        <div className="flex items-center gap-4">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Version {versionName}
          </h1>
          {versionData?.isDefault && (
            <span className="px-2 py-1 rounded-sm text-xs font-bold uppercase tracking-wider bg-primary-light/20 text-blue-700 bg-blue-100">
              DEFAULT
            </span>
          )}
        </div>

        <VersionActionButton
          status={versionData?.status}
          isDefault={versionData?.isDefault}
          pending={busyKind}
          onRelease={() => handleAction("release")}
          onSync={() => handleAction("sync")}
        />
      </div>

      {releaseInProgress ? (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-800">
          <Loader2 className="size-4 shrink-0 animate-spin" />
          <span>
            {busyKind === "sync" ? "Sync in progress" : "Release in progress"} —
            rebuilding BLAST databases and promoting default views.
          </span>
        </div>
      ) : null}

      <section className="mb-8">
        <h2 className="mb-4 text-lg font-bold text-slate-800">Orthology</h2>
        <a
          href={`/admin/versions/${encodeURIComponent(versionName)}/orthology`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
        >
          Manage orthology data
          <ArrowRight className="size-4" />
        </a>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-800">Assemblies</h2>
          <span className="rounded-sm bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
            {assemblies.length} items
          </span>
        </div>

        <div className="grid auto-rows-fr grid-cols-2 gap-4 lg:grid-cols-3">
          {assemblies.map((assembly) => (
            <AssemblyCard
              key={assembly.id}
              assembly={{
                id: assembly.id,
                name: assembly.name,
                speciesCode: assembly.speciesCode,
                speciesName: assembly.speciesName,
                size: formatBytes(assemblySize(assembly.files)),
                infoUrl: assembly.infoUrl,
                image: assemblyImageUrl(assembly.imagePath),
                status: assembly.status,
              }}
              href={`/admin/versions/${encodeURIComponent(versionName)}/assemblies/${encodeURIComponent(assembly.id)}`}
              onSubmit={(values) => handleUpdateAssembly(assembly, values)}
              onDelete={() => handleDeleteAssembly(assembly)}
              onImageUpload={(file) =>
                handleUploadAssemblyImage(assembly, file)
              }
              onImageRemove={() => handleRemoveAssemblyImage(assembly)}
            />
          ))}

          <AddAssemblyCard
            versionName={versionName}
            onCreated={(assembly) => {
              setRefreshKey((prev) => prev + 1);
              toastManager.add({
                type: "success",
                title: `Added assembly ${assembly.name}`,
              });
            }}
          />
        </div>
      </section>
    </div>
  );
}

import { apiFetch } from "@/utils/apiFetch";
import { createVersionResolver } from "@/utils/version";

export type VersionItem = {
  id: number;
  name: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  isDefault: boolean;
  status: "DRAFT" | "PROCESSING" | "ERROR" | "READY" | "MISSING_REQUIRED_FILE";
  totalFileSize: number;
};

type FetchVersionsResponse = {
  data: {
    page: number;
    pageSize: number;
    total: number;
    versions: VersionItem[];
  };
  requestId: string;
};

type CreateVersionInput = {
  name: string;
};

type CreateVersionResponse = {
  data: {
    id: string;
    name: string;
    createdAt: string;
    createdBy: string;
  };
  requestId: string;
};

export type AssemblyVersion = {
  id: number;
  versionId: number;
  name: string;
  speciesCode: string;
  speciesName: string;
  imagePath?: string | null;
  infoUrl?: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
};

type CreateAssemblyVersionInput = {
  name: string;
  speciesName: string;
  infoUrl?: string;
};

type UpdateAssemblyVersionInput = {
  infoUrl?: string;
};

type CreateAssemblyVersionResponse = {
  data: AssemblyVersion;
  requestId: string;
};

export type JobProgress = {
  /** Human-readable stage, e.g. "extracting" (job-type specific). */
  phase?: string;
  /** 0-100, authoritative when present. */
  percent?: number;
  current?: number;
  total?: number;
  /** "files", "bytes", "steps", ... */
  unit?: string;
  /** Server-written label; fall back to the job description. */
  message?: string;
  /** Type-specific extras, e.g. { file: "..." }; generic UI ignores them. */
  details?: Record<string, unknown>;
};

export type FileJobSummary = {
  id: number;
  type: string;
  description: string;
  status: "PENDING" | "RUNNING" | "DONE" | "FAILED";
  payload: any;
  progress?: JobProgress;
  error?: string | null;
};

type FetchJobsResponse = {
  data: FileJobSummary[];
  requestId: string;
};

type ReleaseVersionResponse = {
  data: {
    id: number;
    name: string;
    isDefault: boolean;
    status: VersionItem["status"];
    jobs: FileJobSummary[];
  };
  requestId: string;
};

export type FileDetail = {
  id: string;
  filePath: string;
  fileSize: number;
  uploadStatus: "UPLOADING" | "COMPLETED" | "FAILED";
  createdAt: string;
  createdBy: string;
  completedAt?: string | null;
  jobs: FileJobSummary[];
};

export type VersionDetailFiles = {
  "genomic.fna"?: FileDetail | null;
  "genomic.gff"?: FileDetail | null;
  "rna.fna"?: FileDetail | null;
  "cds.fna"?: FileDetail | null;
  "protein.faa"?: FileDetail | null;
  "dsrna.csv"?: FileDetail | null;
  "jbrowse.track"?: FileDetail[];
  "jbrowse.track.bundle"?: FileDetail[];
  "orthology.tsv"?: FileDetail[];
  "species.synonym"?: FileDetail[];
};

export type AssemblyVersionDetail = AssemblyVersion & {
  status: "DRAFT" | "PROCESSING" | "READY" | "ERROR" | "MISSING_REQUIRED_FILE";
  files: VersionDetailFiles;
};

type FetchVersionDetailResponse = {
  data: {
    id: number;
    name: string;
    isDefault: boolean;
    status:
      "DRAFT" | "PROCESSING" | "READY" | "ERROR" | "MISSING_REQUIRED_FILE";
    createdAt: string;
    createdBy: string;
    updatedAt: string;
    updatedBy: string;
    totalFileSize: number;
    orthologyTSV: FileDetail[];
    orthologyBundle: FileDetail[];
    assemblies: AssemblyVersionDetail[];
  };
  requestId: string;
};

type FetchAssemblyVersionDetailResponse = {
  data: AssemblyVersionDetail;
  requestId: string;
};

export type GeneSearchResult = {
  genes?: string[];
  matchedGenes?: {
    species: string;
    gene: string;
  }[];
  orthologies?: {
    source: string;
    group: string;
    orthologs: {
      species: string;
      genes: {
        gene: string;
        synonyms: string[];
      }[];
    }[];
  }[];
  otherGenes?: {
    species: string;
    gene: string;
  }[];
};

export type GeneHit = NonNullable<GeneSearchResult["matchedGenes"]>[number];

export type SearchOptions = {
  version?: string;
  species?: string;
};

const genomicsService = (fetch: typeof apiFetch = apiFetch) => {
  const fetchVersions = async (opts?: { page: number; pageSize: number }) => {
    const { page = 1, pageSize = 10 } = opts ?? {};
    const url = `/versions?page=${page}&page_size=${pageSize}`;

    return await fetch<FetchVersionsResponse>("genomicsservice", url);
  };

  const fetchPublicVersions = async (): Promise<VersionItem[]> => {
    const res = await fetchVersions({ page: 1, pageSize: 100 });
    return res.data.versions;
  };

  const resolveVersion = createVersionResolver(fetchPublicVersions);

  const createVersion = async (versionInput: CreateVersionInput) => {
    return await fetch<CreateVersionResponse>("genomicsservice", "/versions", {
      method: "POST",
      body: {
        ...versionInput,
      },
    });
  };

  const createAssemblyVersion = async (
    version: string,
    assemblyInput: CreateAssemblyVersionInput,
  ) => {
    return await fetch<CreateAssemblyVersionResponse>(
      "genomicsservice",
      `/versions/${version}/assemblies`,
      {
        method: "POST",
        body: {
          ...assemblyInput,
        },
      },
    );
  };

  const updateAssemblyVersion = async (
    version: string,
    id: string | number,
    assemblyInput: UpdateAssemblyVersionInput,
  ) => {
    return await fetch<CreateAssemblyVersionResponse>(
      "genomicsservice",
      `/versions/${version}/assemblies/${id}`,
      {
        method: "PATCH",
        body: {
          ...assemblyInput,
        },
      },
    );
  };

  const setAssemblyVersionImage = async (
    version: string,
    id: string | number,
    file: File,
  ) => {
    const formData = new FormData();
    formData.append("image", file);
    return await fetch<CreateAssemblyVersionResponse>(
      "genomicsservice",
      `/versions/${version}/assemblies/${id}/image`,
      {
        method: "PUT",
        body: formData,
      },
    );
  };

  const deleteAssemblyVersionImage = async (
    version: string,
    id: string | number,
  ) => {
    return await fetch<undefined>(
      "genomicsservice",
      `/versions/${version}/assemblies/${id}/image`,
      {
        method: "DELETE",
      },
    );
  };

  const fetchManifestTemplate = async (fileType: string) => {
    return await fetch<Blob>(
      "genomicsservice",
      `/upload-files/templates/${fileType}`,
      {
        responseType: "blob",
      },
    );
  };

  const fetchVersionDetail = async (version: string) => {
    return await fetch<FetchVersionDetailResponse>(
      "genomicsservice",
      `/versions/${version}/detail`,
      {
        query: {
          name: version,
        },
      },
    );
  };

  const fetchJobs = async (version: string, types?: string[]) => {
    return await fetch<FetchJobsResponse>("genomicsservice", "/jobs", {
      query: {
        version,
        ...(types && types.length > 0 ? { type: types } : {}),
      },
    });
  };

  const deleteUploadFile = async (id: string) => {
    return await fetch<{ data: FileJobSummary; requestId: string }>(
      "genomicsservice",
      `/upload-files/${id}`,
      {
        method: "DELETE",
      },
    );
  };

  const deleteVersion = async (version: string) => {
    return await fetch<undefined>("genomicsservice", `/versions/${version}`, {
      method: "DELETE",
    });
  };

  const deleteAssemblyVersion = async (
    version: string,
    id: string | number,
  ) => {
    return await fetch<undefined>(
      "genomicsservice",
      `/versions/${version}/assemblies/${id}`,
      {
        method: "DELETE",
      },
    );
  };

  const fetchAssemblyVersionDetail = async (
    version: string,
    id: string | number,
  ) => {
    return await fetch<FetchAssemblyVersionDetailResponse>(
      "genomicsservice",
      `/versions/${version}/assemblies/${id}`,
    );
  };

  const releaseVersion = async (version: string) => {
    return await fetch<ReleaseVersionResponse>(
      "genomicsservice",
      `/versions/${version}/release`,
      {
        method: "POST",
      },
    );
  };

  const search = async (query: string, opts: SearchOptions = {}) => {
    const version = opts.version ?? (await resolveVersion());
    let url = `/search?query=${encodeURIComponent(query)}`;
    if (version) url += `&version=${encodeURIComponent(version)}`;
    if (opts.species) url += `&species=${encodeURIComponent(opts.species)}`;
    const res = await fetch<{
      data: GeneSearchResult;
      requestId: string;
    }>("genomicsservice", url);
    return res.data;
  };

  const suggest = async (query: string, signal?: AbortSignal) => {
    const version = await resolveVersion();
    let url = `/search/_suggest?query=${encodeURIComponent(query)}`;
    if (version) url += `&version=${encodeURIComponent(version)}`;
    const res = await fetch<{
      data: string[];
      requestId: string;
    }>("genomicsservice", url, { signal });
    return res.data;
  };

  return {
    fetchPublicVersions,
    fetchVersions,
    createVersion,
    createAssemblyVersion,
    updateAssemblyVersion,
    setAssemblyVersionImage,
    deleteAssemblyVersionImage,
    fetchManifestTemplate,
    fetchVersionDetail,
    fetchJobs,
    deleteUploadFile,
    deleteVersion,
    deleteAssemblyVersion,
    fetchAssemblyVersionDetail,
    releaseVersion,
    search,
    suggest,
  };
};

export default genomicsService;

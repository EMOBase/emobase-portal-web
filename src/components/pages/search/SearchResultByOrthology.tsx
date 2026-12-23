import type { GeneSearchResult } from "@/utils/services/genomics";
import ExternalGeneLink from "@/components/common/ExternalGeneLink";
import type { AssemblyVersionDetail } from "@/utils/services/genomics";
import { ExternalLink } from "lucide-react";

type OrthologyList = Exclude<GeneSearchResult["orthologies"], undefined>;
type Orthology = OrthologyList[number];

type SearchResultByOrthologyProps = {
  orthologies: OrthologyList;
  assemblies?: AssemblyVersionDetail[];
  version?: string;
};

const SearchResultByOrthology: React.FC<SearchResultByOrthologyProps> = ({
  orthologies,
  assemblies = [],
  version,
}) => {
  const getAssemblyInfoUrl = (species: string) => {
    const assembly = assemblies.find(
      (a) =>
        a.speciesCode === species ||
        a.speciesName === species ||
        a.name === species,
    );
    return assembly?.infoUrl || undefined;
  };

  const getSpeciesDisplayName = (species: string) => {
    const assembly = assemblies.find(
      (a) =>
        a.speciesCode === species ||
        a.speciesName === species ||
        a.name === species,
    );
    if (assembly?.speciesName) return assembly.speciesName;
    if (assembly?.name) return assembly.name;
    return species;
  };

  const getPreferredSpeciesOrder = () => {
    if (assemblies.length > 0) {
      return assemblies
        .map((a) => a.speciesCode || a.speciesName || a.name)
        .filter(Boolean) as string[];
    }
    return [];
  };

  const sortOrthologsByPreferredSpecies = (
    orthologs: Orthology["orthologs"],
  ) => {
    const preferredOrder = getPreferredSpeciesOrder();
    if (preferredOrder.length === 0) {
      return [...orthologs].sort((a, b) => a.species.localeCompare(b.species));
    }

    return [...orthologs].sort((a, b) => {
      const indexA = preferredOrder.findIndex(
        (p) =>
          p === a.species ||
          assemblies.find((asm) => asm.speciesCode === a.species)
            ?.speciesName === p ||
          assemblies.find((asm) => asm.speciesName === a.species)
            ?.speciesCode === p,
      );
      const indexB = preferredOrder.findIndex(
        (p) =>
          p === b.species ||
          assemblies.find((asm) => asm.speciesCode === b.species)
            ?.speciesName === p ||
          assemblies.find((asm) => asm.speciesName === b.species)
            ?.speciesCode === p,
      );
      if (indexA === -1 && indexB === -1)
        return a.species.localeCompare(b.species);
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  };

  const groupedOrthologies = (() => {
    const groups = new Map<
      string,
      { species1: string; species2: string; entries: Orthology[] }
    >();

    for (const orthology of orthologies) {
      const orderedOrthologs = sortOrthologsByPreferredSpecies(
        orthology.orthologs,
      );
      const species1 = orderedOrthologs[0]?.species;
      const species2 = orderedOrthologs[1]?.species;
      if (!species1 || !species2) continue;

      const pairKey = [species1, species2].sort().join("|");
      const group = groups.get(pairKey);
      if (group) {
        group.entries.push(orthology);
      } else {
        groups.set(pairKey, {
          species1,
          species2,
          entries: [orthology],
        });
      }
    }

    return [...groups.values()];
  })();

  return (
    <div className="flex flex-col gap-6">
      {groupedOrthologies.map(({ species1, species2, entries }) => (
        <div
          key={`${species1}|${species2}`}
          className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Algorithm
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {getSpeciesDisplayName(species1)}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {getSpeciesDisplayName(species2)}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Link to tree
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {entries.map(({ group, source, orthologs }, index) => (
                  <tr
                    key={`${group}-${source}-${index}`}
                    className="hover:bg-slate-50/50 transition-colors [&>td]:align-top"
                  >
                    <td className="px-6 py-5 whitespace-nowrap text-sm font-medium text-slate-900">
                      {source}
                    </td>
                    {[species1, species2].map((species) => {
                      const genes =
                        orthologs.find((o) => o.species === species)?.genes ??
                        [];
                      const infoUrl = getAssemblyInfoUrl(species);

                      return (
                        <td key={species} className="px-6 py-5 text-sm">
                          <div className="grid grid-cols-[repeat(2,max-content)] gap-x-4 gap-y-2">
                            {genes.length > 0 ? (
                              genes.map(({ gene, synonyms }) => (
                                <div
                                  key={gene}
                                  className="flex items-center gap-1 flex-wrap min-w-0 justify-self-start"
                                >
                                  <ExternalGeneLink
                                    gene={gene}
                                    species={species}
                                    assemblyInfoUrl={infoUrl}
                                    version={version}
                                  />
                                  {synonyms.length > 0 && (
                                    <span className="text-slate-500">
                                      ({synonyms.join(", ")})
                                    </span>
                                  )}
                                </div>
                              ))
                            ) : (
                              <span className="text-slate-400 italic">
                                No genes
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-slate-500">
                      {source.toLowerCase() === "eggnog6" ? (
                        <a
                          href={`http://eggnog6.embl.de/search/ogs/${group}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-700 hover:text-slate-900 transition-colors inline-flex items-center gap-1 font-mono text-xs bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded"
                        >
                          {group}
                          <ExternalLink className="size-3.5" />
                        </a>
                      ) : (
                        <span className="text-slate-300 italic">
                          No tree available
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="bg-slate-50 px-6 py-3 border border-slate-200 rounded-xl flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Showing {orthologies.length}{" "}
          {orthologies.length === 1 ? "orthogroup" : "orthogroups"} based on
          orthology search.
        </span>
      </div>
    </div>
  );
};

export default SearchResultByOrthology;

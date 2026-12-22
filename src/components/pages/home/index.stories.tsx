import type { Meta, StoryObj } from "@storybook/react-vite";

import type { AssemblyVersionDetail } from "@/utils/services/genomics";

import HomePage from "./index";

const assembly = (
  overrides: Partial<AssemblyVersionDetail>,
): AssemblyVersionDetail => ({
  id: 1,
  versionId: 1,
  name: "Tcas 5.2",
  speciesCode: "Tcas",
  speciesName: "Tribolium castaneum",
  imagePath: null,
  infoUrl: "https://example.org",
  createdAt: "2026-01-01T00:00:00Z",
  createdBy: "admin",
  updatedAt: "2026-01-01T00:00:00Z",
  updatedBy: "admin",
  status: "READY",
  files: {},
  ...overrides,
});

const meta: Meta<typeof HomePage> = {
  title: "Home/HomePage",
  component: HomePage,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof HomePage>;

export const NoAssemblies: Story = {
  args: {
    assemblies: [],
  },
};

export const WithAssemblies: Story = {
  args: {
    versionName: "example_v1",
    assemblies: [
      assembly({ id: 1 }),
      assembly({
        id: 2,
        name: "Dmel",
        speciesCode: "Dmel",
        speciesName: "Drosophila melanogaster",
        infoUrl: null,
      }),
    ],
  },
};

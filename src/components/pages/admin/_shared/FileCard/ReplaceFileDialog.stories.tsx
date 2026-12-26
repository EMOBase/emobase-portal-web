import type { Meta, StoryObj } from "@storybook/react-vite";

import ReplaceFileDialog from "./ReplaceFileDialog";

const meta = {
  title: "Admin/_shared/ReplaceFileDialog",
  component: ReplaceFileDialog,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    open: true,
    currentName: "iB_TC.csv.gz",
    newName: "iB_sequence.csv.gz",
    fileType: "dsrna.csv",
    onConfirm: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof ReplaceFileDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DsRNA: Story = {
  name: "dsrna.csv — index rebuild",
};

export const Genome: Story = {
  name: "genomic.fna — assembly and BLAST rebuild",
  args: {
    fileType: "genomic.fna",
    currentName: "GCF_000002335.3_Tcas5.2_genomic.fna.gz",
    newName: "Tcas5.3_genomic.fna.gz",
  },
};

export const UnknownType: Story = {
  name: "unknown type — no rebuild note",
  args: {
    fileType: "something.else",
    currentName: undefined,
  },
};

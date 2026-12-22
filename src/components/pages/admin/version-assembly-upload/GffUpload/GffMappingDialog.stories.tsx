import type { Meta, StoryObj } from "@storybook/react-vite";

import { GffMappingDialog } from "./GffMappingDialog";

const meta = {
  title: "Admin/version-assembly-upload/GffMappingDialog",
  component: GffMappingDialog,
  parameters: {
    layout: "fullscreen",
  },
  args: {
    isOpen: true,
    isParsing: false,
    attributes: {
      dbxref: ["GeneID:TC000021", "GeneID:TC000029"],
      ID: ["gene-TC000021"],
      Name: ["vermilion"],
    },
    subAttributesMap: { dbxref: ["GeneID"] },
    onClose: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof GffMappingDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstUpload: Story = {
  name: "First upload — neutral confirm",
};

export const Replacing: Story = {
  name: "Replacing — destructive confirm",
  args: {
    isReplacing: true,
    currentFileName: "OGS3.gff.gz",
    newFileName: "OGS4.gff.gz",
  },
};

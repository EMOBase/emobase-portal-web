import type { Meta, StoryObj } from "@storybook/react-vite";

import VersionActionButton from "./VersionActionButton";

const meta = {
  title: "Admin/Version Detail/VersionActionButton",
  component: VersionActionButton,
  parameters: {
    layout: "centered",
  },
  args: {
    status: "READY",
    isDefault: false,
    busy: false,
    onRelease: () => {},
  },
  argTypes: {
    status: {
      control: "select",
      options: [
        "DRAFT",
        "PROCESSING",
        "READY",
        "ERROR",
        "MISSING_REQUIRED_FILE",
      ],
    },
    busy: { control: "boolean" },
  },
} satisfies Meta<typeof VersionActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SetAsDefault: Story = {
  name: "Set as Default (READY, not default)",
};

export const SetAsDefaultStarted: Story = {
  name: "Set as Default started (PROCESSING)",
  args: { status: "PROCESSING", busy: true },
};

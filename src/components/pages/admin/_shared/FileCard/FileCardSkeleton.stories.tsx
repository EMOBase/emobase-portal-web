import type { Meta, StoryObj } from "@storybook/react-vite";

import { FileCardSkeleton } from "./FileCardSkeleton";

const meta = {
  title: "Admin/_shared/FileCardSkeleton",
  component: FileCardSkeleton,
  parameters: {
    layout: "padded",
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-6xl">
        <Story />
      </div>
    ),
  ],
  args: {
    size: "md",
  },
  argTypes: {
    size: { control: "select", options: ["sm", "md"] },
  },
} satisfies Meta<typeof FileCardSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: {
    size: "sm",
  },
};

export const List: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid gap-4">
      <FileCardSkeleton />
      <FileCardSkeleton />
      <FileCardSkeleton size="sm" />
    </div>
  ),
};

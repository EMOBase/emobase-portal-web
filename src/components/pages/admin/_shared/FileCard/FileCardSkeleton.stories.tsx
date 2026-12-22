import type { Meta, StoryObj } from "@storybook/react-vite";

import { FileCardSkeleton } from "./FileCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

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

export const TrackGroups: Story = {
  name: "Track groups",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid gap-6">
      {[0, 1].map((group) => (
        <section key={group} className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
          <div className="grid gap-4">
            <FileCardSkeleton size="sm" />
            {group === 0 ? <FileCardSkeleton size="sm" /> : null}
          </div>
        </section>
      ))}
    </div>
  ),
};

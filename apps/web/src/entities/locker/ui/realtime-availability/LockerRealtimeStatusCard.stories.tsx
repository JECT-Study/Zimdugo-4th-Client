import type { Meta, StoryObj } from "@storybook/react";
import { LockerRealtimeStatusCard } from "./LockerRealtimeStatusCard";

const meta = {
  title: "Product/Locker Detail/Realtime Status Card",
  component: LockerRealtimeStatusCard,
  parameters: {
    layout: "centered",
  },
  args: {
    availability: {
      isAvailable: true,
      smallAvailableCount: 4,
      mediumAvailableCount: 2,
      largeAvailableCount: 0,
      fetchedAt: new Date().toISOString(),
    },
  },
} satisfies Meta<typeof LockerRealtimeStatusCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Inline: Story = {
  args: {
    variant: "inline",
  },
};

export const AllAvailable: Story = {
  args: {
    availability: {
      isAvailable: true,
      smallAvailableCount: 4,
      mediumAvailableCount: 2,
      largeAvailableCount: 1,
      fetchedAt: new Date().toISOString(),
    },
  },
};

export const AllClosed: Story = {
  args: {
    availability: {
      isAvailable: true,
      smallAvailableCount: 0,
      mediumAvailableCount: 0,
      largeAvailableCount: 0,
      fetchedAt: new Date().toISOString(),
    },
  },
};

export const Stale: Story = {
  args: {
    availability: {
      isAvailable: true,
      smallAvailableCount: 4,
      mediumAvailableCount: 2,
      largeAvailableCount: 0,
      fetchedAt: "2026-12-27T14:00:00.013473",
      oldestFetchedAt: "2026-12-27T12:00:00.482911",
      secondsUntilStale: 0,
      staleAt: 0,
    },
  },
};

export const StaleInline: Story = {
  args: {
    ...Stale.args,
    variant: "inline",
  },
};

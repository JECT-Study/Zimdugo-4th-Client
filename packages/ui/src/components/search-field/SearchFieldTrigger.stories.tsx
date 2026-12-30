import type { Meta, StoryObj } from "@storybook/react";
import { SearchField } from "./SearchField.tsx";
import { SearchFieldTrigger } from "./SearchFieldTrigger.tsx";

const meta = {
  title: "Design System/Components/Controls/SearchFieldTrigger",
  component: SearchFieldTrigger,
  parameters: { layout: "centered" },
  args: {
    label: "검색어 입력",
    placeholder: "검색어를 입력하세요",
    value: "",
    onClick: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ width: "358px" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchFieldTrigger>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithValue: Story = {
  args: { value: "강남역" },
};

export const LongValue: Story = {
  args: { value: "강남역 신분당선 환승 통로 지하 1층 개찰구 안쪽 물품보관함" },
};

export const WithSearchField: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "12px" }}>
      <SearchFieldTrigger {...args} />
      <SearchField
        variant="searchHome"
        searchIconPlacement="left"
        placeholder={args.placeholder}
        aria-label={args.label}
      />
    </div>
  ),
};

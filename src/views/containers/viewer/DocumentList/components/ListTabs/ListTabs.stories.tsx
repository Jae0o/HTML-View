import type { Meta, StoryObj } from "@storybook/react-vite";

import ListTabs from "./ListTabs";

const meta: Meta<typeof ListTabs> = {
  title: "viewer/containers/DocumentList/ListTabs",
  component: ListTabs,
  args: { view: "all", onChange: () => {} },
};

export default meta;

type Story = StoryObj<typeof meta>;

/** 폴더 — 등록 폴더를 폴더 구조대로 본다 */
export const Folders: Story = {};

/** 최근 — 최근 수정한 폴더부터 본다 */
export const Recent: Story = { args: { view: "recent" } };

/** 즐겨찾기 — 별을 켠 것만 본다 */
export const Favorites: Story = { args: { view: "favorites" } };

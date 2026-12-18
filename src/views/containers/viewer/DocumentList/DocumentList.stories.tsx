import { type RegisteredFolder, useFolderStore } from "@libs/features/folder";
import { favoriteKey, useViewerStore } from "@libs/features/viewer";

import type { Meta, StoryObj } from "@storybook/react-vite";

import DocumentList from "./DocumentList";

// 스토리용 등록 폴더 — 폴더 연결(handle)은 실제 폴더 이름만 쓴다(이름 변경 입력 칸을 비우면 보이는 글자)
const document = (name: string) => ({ name, fileName: `${name}.html`, handle: {} as FileSystemFileHandle });
const mdDocument = (name: string) => ({ name, fileName: `${name}.md`, handle: {} as FileSystemFileHandle });

const FOLDERS = [
  {
    id: "sample",
    name: "sample-project",
    handle: { name: "sample-project" },
    status: "connected",
    htmlFolders: [
      { path: "", documents: [document("개요")] },
      {
        path: "001-create-side-menu",
        documents: [document("구현 분석"), mdDocument("구현 분석.ai"), document("플랜")],
      },
      { path: ".claude / docs", documents: [mdDocument("README")] },
      {
        path: "003-refactor-side-menu-with-a-very-long-folder-name-for-truncation / completed",
        documents: [document("결과 보고")],
      },
    ],
    hiddenPaths: [],
  },
  {
    id: "empty",
    name: "empty-project",
    handle: { name: "empty-project" },
    status: "connected",
    htmlFolders: [],
    hiddenPaths: [],
  },
  {
    id: "lost",
    name: "moved-project",
    handle: { name: "moved-project" },
    status: "disconnected",
    htmlFolders: [],
    hiddenPaths: [],
  },
] as unknown as RegisteredFolder[];

const meta: Meta<typeof DocumentList> = {
  title: "viewer/containers/DocumentList",
  component: DocumentList,
  parameters: { layout: "fullscreen" },
  decorators: [
    Story => (
      <div className="relative h-screen bg-bg-subtle">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    useFolderStore.setState({ isRestored: true, folders: FOLDERS });
    useViewerStore.setState({
      isListOpen: true,
      isListDismissed: false,
      selectedDocument: null,
      favorites: [],
      listView: "all",
      visibleFormats: ["html", "md"],
      expandedFolderIds: [],
      expandedHtmlFolders: [],
      // 「?」 를 누르면 열림 상태만 남는다(이 스토리에는 도움말 창이 없다) — 스토리마다 닫아 둔다
      isHelpOpen: false,
    });
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

/** 열린 목록 — 들어오면 폴더가 모두 접혀 있다 */
export const Open: Story = {};

/** 폴더를 펼쳤을 때 — 보던 문서의 줄이 초록 바탕이다 */
export const WithSelectedDocument: Story = {
  beforeEach: () => {
    useViewerStore.setState({
      selectedDocument: { folderId: "sample", path: "001-create-side-menu", fileName: "플랜.html" },
      expandedFolderIds: ["sample"],
      expandedHtmlFolders: [favoriteKey({ kind: "htmlFolder", folderId: "sample", path: "001-create-side-menu" })],
    });
  },
};

/** 접힌 목록 — 열기 버튼만 남는다 */
export const Closed: Story = {
  beforeEach: () => {
    useViewerStore.setState({ isListOpen: false });
  },
};

/** 등록된 폴더가 없을 때 */
export const NoFolder: Story = {
  beforeEach: () => {
    useFolderStore.setState({ isRestored: true, folders: [] });
  },
};

// 스토리용 최근 문서 — 읽으면 정해 둔 시간만큼 전에 수정한 파일이 나온다
const recentDocument = (name: string, minutesAgo: number) => ({
  name,
  fileName: `${name}.html`,
  handle: {
    getFile: async () => new File([""], `${name}.html`, { lastModified: Date.now() - minutesAgo * 60_000 }),
  } as unknown as FileSystemFileHandle,
});
const RECENT_FOLDERS = [
  {
    ...FOLDERS[0],
    htmlFolders: [
      { path: "001-create-side-menu", documents: [recentDocument("구현 분석", 60 * 24), recentDocument("플랜", 12)] },
      { path: "", documents: [recentDocument("개요", 60 * 24 * 400)] },
      {
        path: "003-refactor-side-menu-with-a-very-long-folder-name-for-truncation / completed",
        documents: [recentDocument("결과 보고", 0)],
      },
    ],
  },
];

/** 최근 탭 — 최근 수정한 폴더부터. 누르면 그 안의 문서가 최근 것부터 펼쳐진다 */
export const RecentView: Story = {
  beforeEach: () => {
    useFolderStore.setState({ isRestored: true, folders: RECENT_FOLDERS });
    useViewerStore.setState({ listView: "recent" });
  },
};

/** 최근 탭 — 수정 시각을 처음 읽는 동안 */
export const RecentViewReading: Story = {
  beforeEach: () => {
    const pending = { ...recentDocument("개요", 0), handle: { getFile: () => new Promise<File>(() => {}) } };

    useFolderStore.setState({
      isRestored: true,
      folders: [{ ...FOLDERS[0], htmlFolders: [{ path: "", documents: [pending] }] }] as unknown as RegisteredFolder[],
    });
    useViewerStore.setState({ listView: "recent" });
  },
};

/** 최근 탭 — 보일 문서가 없을 때 */
export const RecentViewEmpty: Story = {
  beforeEach: () => {
    useFolderStore.setState({ isRestored: true, folders: [] });
    useViewerStore.setState({ listView: "recent" });
  },
};

/** 폴더 탭에서 켠 별 — 켜진 줄은 노란 별이 늘 보인다 */
export const WithFavorites: Story = {
  beforeEach: () => {
    useViewerStore.setState({
      expandedFolderIds: ["sample"],
      favorites: [
        { kind: "htmlFolder", folderId: "sample", path: "001-create-side-menu" },
        { kind: "folder", folderId: "empty" },
      ],
    });
  },
};

/** 즐겨찾기 탭 — 켠 순서대로. HTML 폴더는 「등록 폴더 / 경로」 이름으로 보인다 */
export const FavoritesView: Story = {
  beforeEach: () => {
    useViewerStore.setState({
      listView: "favorites",
      favorites: [
        { kind: "document", folderId: "sample", path: "001-create-side-menu", fileName: "플랜.html" },
        { kind: "htmlFolder", folderId: "sample", path: "001-create-side-menu" },
        { kind: "folder", folderId: "sample" },
      ],
    });
  },
};

/** 즐겨찾기 탭 — 즐겨찾기가 없을 때 */
export const FavoritesViewEmpty: Story = {
  beforeEach: () => {
    useViewerStore.setState({ listView: "favorites", favorites: [] });
  },
};

/** MD 만 — HTML 칩을 끄면 HTML 만 든 폴더 줄이 빠지고, MD 칩은 끌 수 없어 흐리다 */
export const MdOnly: Story = {
  beforeEach: () => {
    useViewerStore.setState({ visibleFormats: ["md"], expandedFolderIds: ["sample"] });
  },
};

/** HTML 만 — MD 칩을 끄면 HTML 칩은 끌 수 없어 흐리다 */
export const HtmlOnly: Story = {
  beforeEach: () => {
    useViewerStore.setState({ visibleFormats: ["html"], expandedFolderIds: ["sample"] });
  },
};

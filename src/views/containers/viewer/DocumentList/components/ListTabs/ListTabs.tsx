import type { ListView } from "@libs/features/viewer";

interface ListTabsProps {
  view: ListView;
  onChange: (view: ListView) => void;
}

const TABS: { view: ListView; label: string }[] = [
  { view: "recent", label: "최근" },
  { view: "favorites", label: "즐겨찾기" },
  { view: "all", label: "폴더" },
];

// 높이 · 안쪽 여백 · 둥글기는 옆에 나란히 놓이는 칩(FilterChip)과 같다
const TAB_ON_CLASS =
  "inline-flex h-[2.4rem] cursor-pointer items-center rounded-6 bg-surface-active px-8 text-sm font-semibold text-text-primary";
const TAB_OFF_CLASS =
  "inline-flex h-[2.4rem] cursor-pointer items-center rounded-6 bg-transparent px-8 text-sm text-text-secondary hover:bg-surface-hover";

/** 목록 탭 — 최근 · 즐겨찾기 · 폴더 중 하나만 켜진다 (결정 RL-A1, 순서 2026-12-18). 눌림 상태(aria-pressed)로 알린다 */
const ListTabs = ({ view, onChange }: ListTabsProps) => (
  <div
    role="group"
    aria-label="목록 보기"
    className="flex items-center"
  >
    {TABS.map(tab => (
      <button
        key={tab.view}
        type="button"
        aria-pressed={tab.view === view}
        onClick={() => onChange(tab.view)}
        className={tab.view === view ? TAB_ON_CLASS : TAB_OFF_CLASS}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

export default ListTabs;

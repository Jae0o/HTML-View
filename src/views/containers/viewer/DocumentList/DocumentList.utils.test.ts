import type { FolderMatch, RegisteredFolder } from "@libs/features/folder";
import type { ResolvedFavorite } from "@libs/features/viewer";

import { favoriteLabel, filterFavorites, modifiedLabel, resolveRecentFolders } from "./DocumentList.utils";

import { describe, expect, it } from "vitest";

const document = { name: "결과 보고", fileName: "결과 보고.html", handle: {} as FileSystemFileHandle };
const folder = { id: "a", name: "Docs", status: "connected", htmlFolders: [] } as unknown as RegisteredFolder;

const favorites: ResolvedFavorite[] = [
  { item: { kind: "folder", folderId: "a" }, kind: "folder", folder },
  {
    item: { kind: "htmlFolder", folderId: "a", path: "plan-a" },
    kind: "htmlFolder",
    folder,
    htmlFolder: { path: "plan-a", documents: [document] },
  },
  {
    item: { kind: "htmlFolder", folderId: "a", path: "" },
    kind: "htmlFolder",
    folder,
    htmlFolder: { path: "", documents: [] },
  },
  {
    item: { kind: "document", folderId: "a", path: "plan-a", fileName: "결과 보고.html" },
    kind: "document",
    folder,
    path: "plan-a",
    document,
  },
];

describe("favoriteLabel", () => {
  it("등록 폴더는 이름, HTML 폴더는 「등록 폴더 / 경로」, 문서는 문서 이름이다", () => {
    expect(favorites.map(favoriteLabel)).toEqual(["Docs", "Docs / plan-a", "Docs / 최상위", "결과 보고"]);
  });
});

describe("filterFavorites", () => {
  it("줄 이름으로 거르고 문서 이름도 본다 (대소문자 무관)", () => {
    expect(filterFavorites(favorites, "PLAN").map(favoriteLabel)).toEqual(["Docs / plan-a"]);
    expect(filterFavorites(favorites, "보고").map(favoriteLabel)).toEqual(["결과 보고"]);
    expect(filterFavorites(favorites, " ")).toBe(favorites);
  });
});

describe("resolveRecentFolders", () => {
  const times = new Map<FileSystemFileHandle, number>();
  const entry = (fileName: string, modifiedAt?: number) => {
    const handle = { name: fileName } as FileSystemFileHandle;
    if (modifiedAt !== undefined) times.set(handle, modifiedAt);

    return { name: fileName, fileName, handle };
  };
  const match = (htmlFolders: RegisteredFolder["htmlFolders"], documentMatchedPaths: string[] = []): FolderMatch => ({
    folder: { ...folder, htmlFolders },
    documentMatchedPaths,
  });

  it("폴더도 그 안의 문서도 최근 수정한 것부터 놓고, 시각을 못 읽은 문서 · 폴더는 뺀다", () => {
    const recents = resolveRecentFolders(
      [
        match([
          { path: "old", documents: [entry("a.html", 10)] },
          { path: "new", documents: [entry("b.html", 20), entry("c.html", 40), entry("d.html")] },
          { path: "unread", documents: [entry("e.html")] },
        ]),
        match([{ path: "middle", documents: [entry("f.html", 30)] }], ["middle"]),
      ],
      times,
    );

    expect(recents.map(({ htmlFolder, modifiedAt }) => [htmlFolder.path, modifiedAt])).toEqual([
      ["new", 40],
      ["middle", 30],
      ["old", 10],
    ]);
    expect(recents[0].htmlFolder.documents.map(({ fileName }) => fileName)).toEqual(["c.html", "b.html"]);
    expect(recents.map(({ forceExpanded }) => forceExpanded)).toEqual([false, true, false]);
  });

  it("20개까지만 준다", () => {
    const htmlFolders = Array.from({ length: 25 }, (_, index) => ({
      path: `plan-${index}`,
      documents: [entry("a.html", index)],
    }));
    const recents = resolveRecentFolders([match(htmlFolders)], times);

    expect(recents).toHaveLength(20);
    expect(recents[0].htmlFolder.path).toBe("plan-24");
  });
});

describe("modifiedLabel", () => {
  const now = new Date(2026, 11, 17, 10, 0).getTime();
  const label = (...args: [number, number, number, number, number]) => modifiedLabel(new Date(...args).getTime(), now);

  it("한 시간 안은 분으로, 오늘은 시간으로 쓴다", () => {
    expect(modifiedLabel(now - 59_000, now)).toBe("방금");
    expect(modifiedLabel(now + 5_000, now)).toBe("방금");
    expect(label(2026, 11, 17, 9, 48)).toBe("12분 전");
    expect(label(2026, 11, 17, 9, 0)).toBe("1시간 전");
    expect(label(2026, 11, 17, 0, 0)).toBe("10시간 전");
  });

  it("날짜가 바뀌면 어제 · N일 전 · 날짜로 쓴다", () => {
    expect(label(2026, 11, 16, 23, 59)).toBe("어제");
    expect(label(2026, 11, 15, 12, 0)).toBe("2일 전");
    expect(label(2026, 11, 11, 12, 0)).toBe("6일 전");
    expect(label(2026, 11, 10, 12, 0)).toBe("12월 10일");
    expect(label(2025, 2, 5, 12, 0)).toBe("2025.03.05");
  });
});

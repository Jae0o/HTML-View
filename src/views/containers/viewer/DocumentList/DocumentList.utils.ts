import { type FolderMatch, type HtmlFolder, type RegisteredFolder, toSearchText } from "@libs/features/folder";
import type { ResolvedFavorite } from "@libs/features/viewer";

import { RECENT_FOLDER_LIMIT, ROOT_FOLDER_LABEL } from "./DocumentList.constants";

/** 등록 폴더 밖에서 쓰는 HTML 폴더 줄 이름 — 「등록 폴더 / 경로」 */
export const htmlFolderLabel = (folder: RegisteredFolder, htmlFolder: HtmlFolder): string =>
  `${folder.name} / ${htmlFolder.path || ROOT_FOLDER_LABEL}`;

/** 즐겨찾기 탭에서 쓰는 줄 이름 — 등록 폴더는 이름, HTML 폴더는 「등록 폴더 / 경로」, 문서는 문서 이름 */
export const favoriteLabel = (favorite: ResolvedFavorite): string => {
  if (favorite.kind === "folder") return favorite.folder.name;
  if (favorite.kind === "document") return favorite.document.name;

  return htmlFolderLabel(favorite.folder, favorite.htmlFolder);
};

/** 즐겨찾기를 줄 이름으로 거른다 (대소문자 · 한글 자모 풀림을 가리지 않는다) — 문서 이름도 본다 */
export const filterFavorites = (favorites: ResolvedFavorite[], query: string): ResolvedFavorite[] => {
  const keyword = toSearchText(query.trim());
  if (!keyword) return favorites;

  return favorites.filter(favorite => toSearchText(favoriteLabel(favorite)).includes(keyword));
};

/** 최근 탭의 줄 한 개 — 최근 수정한 문서가 든 HTML 폴더 */
export interface RecentFolder {
  folder: RegisteredFolder;
  /** 문서는 최근 수정한 것부터 */
  htmlFolder: HtmlFolder;
  /** 안의 문서 중 가장 최근에 수정한 시각 */
  modifiedAt: number;
  /** 검색에서 문서 이름이 맞은 폴더 — 펼쳐서 보여 준다 */
  forceExpanded: boolean;
}

/** 검색 · 형식으로 거른 목록을 최근 수정한 폴더부터 줄 세운다 — 20개까지. 수정 시각을 못 읽은 문서는 뺀다 */
export const resolveRecentFolders = (
  matches: FolderMatch[],
  modifiedTimes: ReadonlyMap<FileSystemFileHandle, number>,
): RecentFolder[] =>
  matches
    .flatMap(({ folder, documentMatchedPaths }) =>
      folder.htmlFolders.flatMap((htmlFolder): RecentFolder[] => {
        const timeOf = (handle: FileSystemFileHandle) => modifiedTimes.get(handle) ?? 0;
        const documents = htmlFolder.documents
          .filter(({ handle }) => modifiedTimes.has(handle))
          .toSorted((a, b) => timeOf(b.handle) - timeOf(a.handle));
        if (documents.length === 0) return [];

        return [
          {
            folder,
            htmlFolder: { ...htmlFolder, documents },
            modifiedAt: timeOf(documents[0].handle),
            forceExpanded: documentMatchedPaths.includes(htmlFolder.path),
          },
        ];
      }),
    )
    .toSorted((a, b) => b.modifiedAt - a.modifiedAt)
    .slice(0, RECENT_FOLDER_LIMIT);

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** 목록의 시각 — 방금 · N분 전 · N시간 전 · 어제 · N일 전(2 ~ 6일) · M월 D일(올해) · YYYY.MM.DD. 한 시간이 넘으면 날짜가 바뀌었는지로 나눈다 */
export const modifiedLabel = (modifiedAt: number, now: number): string => {
  const elapsed = now - modifiedAt;
  if (elapsed < MINUTE_MS) return "방금";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}분 전`;

  const date = new Date(modifiedAt);
  const today = new Date(now);
  // 하루가 23 · 25시간인 날(서머타임)이 있어도 맞게 반올림한다
  const days = Math.round((startOfDay(today) - startOfDay(date)) / DAY_MS);

  if (days === 0) return `${Math.floor(elapsed / HOUR_MS)}시간 전`;
  if (days === 1) return "어제";
  if (days <= 6) return `${days}일 전`;
  if (date.getFullYear() === today.getFullYear()) return `${date.getMonth() + 1}월 ${date.getDate()}일`;

  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}.${month}.${day}`;
};

import type { DocumentLocation } from "@libs/features/folder";

/** 즐겨찾기 한 개 — folder 등록 폴더 · htmlFolder HTML 폴더 · document 문서 */
export type FavoriteItem =
  | { kind: "folder"; folderId: string }
  | { kind: "htmlFolder"; folderId: string; path: string }
  | { kind: "document"; folderId: string; path: string; fileName: string };

/** 문서 링크(#doc=…)로 들어왔는데 아직 못 연 문서 */
export interface PendingLink {
  /** 링크의 경로 */
  path: string;
  /** 링크로 들어오기 전에 보던 문서 — 새로 고침이면 링크가 이 문서를 가리킨다 */
  previous: DocumentLocation | null;
}

/** 목록 탭 — all 폴더 · recent 최근 · favorites 즐겨찾기 */
export type ListView = "all" | "recent" | "favorites";

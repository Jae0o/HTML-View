import { type DocumentLocation, type RegisteredFolder, joinPath, splitPath } from "@libs/features/folder";

import type { PendingLink } from "../types";

// 주소의 # 뒤는 서버로 가지 않는다 — 문서 경로가 배포 서버에 남지 않는다
const LINK_PREFIX = "#doc=";

// macOS 는 파일 이름의 한글 자모를 풀어 저장하기도 한다 — 합친 글자로 맞춰 견준다
const toComposed = (text: string): string => text.normalize("NFC");

/** 주소의 # 부분에서 문서 경로를 꺼낸다 — 문서 링크가 아니면 null */
export const readDocumentLink = (hash: string): string | null => {
  if (!hash.startsWith(LINK_PREFIX)) return null;

  const path = hash.slice(LINK_PREFIX.length);

  try {
    return decodeURIComponent(path) || null;
  } catch {
    // 잘못 바꿔 쓴 주소(% 하나만 든 이름 등) — 글자 그대로 찾는다. 무시하면 전에 보던 문서가 열려 링크의 문서로 착각한다
    return path;
  }
};

// 실제 폴더 이름부터 파일 이름까지 — 그 폴더가 등록 해제됐으면 null
const documentNames = (
  folders: RegisteredFolder[],
  { folderId, path, fileName }: DocumentLocation,
): string[] | null => {
  const folder = folders.find(({ id }) => id === folderId);

  return folder ? [folder.handle.name, ...splitPath(path), fileName] : null;
};

/** 고른 문서를 가리키는 주소의 # 부분 — 실제 폴더 이름부터 파일 이름까지. 가리킬 문서가 없으면 빈 글자 */
export const documentLinkHash = (folders: RegisteredFolder[], selected: DocumentLocation | null): string => {
  const names = selected && documentNames(folders, selected);

  return names ? LINK_PREFIX + names.map(encodeURIComponent).join("/") : "";
};

/**
 * 링크가 가리키는 것.
 * found 문서를 찾음 · disconnected 폴더 연결이 끊겨 아직 모름 · missing 등록 폴더 안에 그 문서가 없음 · unregistered 등록되지 않은 폴더
 */
export type DocumentLinkTarget =
  | { kind: "found"; location: DocumentLocation }
  | { kind: "disconnected" | "missing"; folderId: string }
  | { kind: "unregistered" };

/**
 * 링크의 경로로 문서를 찾는다. 전에 보던 문서를 가리키면(새로 고침) 그 문서다 — 실제 이름이 같은 폴더가 둘이어도 바뀌지 않는다.
 * 아니면 경로 앞부분은 등록 폴더보다 위일 수 있다(홈 폴더 기준 경로) —
 * 경로 안에서 등록 폴더의 실제 이름과 같은 자리를 모두 찾고, 그 뒤를 등록 폴더 아래 경로로 본다.
 * 결과의 자리는 링크의 글자가 아니라 목록에 있는 값이다 — 그래야 고른 문서로 다시 찾을 수 있다
 */
export const resolveDocumentLink = (
  folders: RegisteredFolder[],
  { path: linkPath, previous }: PendingLink,
): DocumentLinkTarget => {
  const names = toComposed(linkPath).split("/").filter(Boolean);
  const previousNames = previous && documentNames(folders, previous);
  if (previousNames && toComposed(previousNames.join("/")) === names.join("/")) {
    return { kind: "found", location: previous };
  }

  const fileName = names.at(-1);
  const candidates = names
    .slice(0, -1)
    .flatMap((name, index) =>
      folders
        .filter(folder => toComposed(folder.handle.name) === name)
        .map(folder => ({ folder, path: joinPath(names.slice(index + 1, -1)) })),
    );

  for (const { folder, path } of candidates) {
    const htmlFolder = folder.htmlFolders.find(item => toComposed(item.path) === path);
    const document = htmlFolder?.documents.find(item => toComposed(item.fileName) === fileName);

    if (htmlFolder && document) {
      return {
        kind: "found",
        location: { folderId: folder.id, path: htmlFolder.path, fileName: document.fileName },
      };
    }
  }

  // 끊긴 폴더에 들어 있을 수 있다 — 없다고 하기 전에 다시 연결하게 한다
  const disconnected = candidates.find(({ folder }) => folder.status === "disconnected");
  if (disconnected) return { kind: "disconnected", folderId: disconnected.folder.id };

  return candidates.length > 0 ? { kind: "missing", folderId: candidates[0].folder.id } : { kind: "unregistered" };
};

import { useEffect, useState } from "react";

import type { RegisteredFolder } from "@libs/features/folder";

interface ModifiedTimes {
  /** 문서 연결(handle)마다 마지막으로 수정한 시각 — 못 읽은 문서는 없다 */
  times: ReadonlyMap<FileSystemFileHandle, number>;
  /** 이 값을 읽은 목록 — 지금 목록과 다르면 새 목록을 읽는 중이다 */
  folders: RegisteredFolder[];
  /** 이 값을 읽은 때 — 「N분 전」 은 이때를 기준으로 센다 */
  readAt: number;
}

const readModifiedTimes = async (folders: RegisteredFolder[]): Promise<ModifiedTimes> => {
  const times = new Map<FileSystemFileHandle, number>();
  const documents = folders.flatMap(folder => folder.htmlFolders).flatMap(htmlFolder => htmlFolder.documents);

  await Promise.all(
    documents.map(async ({ handle }) => {
      try {
        times.set(handle, (await handle.getFile()).lastModified);
      } catch {
        // 그사이 지워졌거나 읽을 수 없는 문서 — 최근 탭에서 뺀다
      }
    }),
  );

  return { times, folders, readAt: Date.now() };
};

/**
 * 등록 폴더 안 문서들의 수정 시각을 읽는다. 처음 다 읽기 전에는 null.
 * 최근 탭이 보일 때만(isActive) 읽고, 목록이 바뀌거나 이 창으로 돌아오면 다시 읽는다 —
 * 다시 훑기는 내용만 고친 문서를 알아채지 못한다. 다시 읽는 동안에는 전에 읽은 값을 그대로 준다
 */
const useModifiedTimes = (folders: RegisteredFolder[], isActive: boolean): ModifiedTimes | null => {
  const [modifiedTimes, setModifiedTimes] = useState<ModifiedTimes | null>(null);

  useEffect(() => {
    if (!isActive) return;

    // 겹쳐 읽으면(창을 빠르게 오갈 때) 마지막에 시작한 것만 쓴다. 정리할 때도 올려 늦게 온 결과를 버린다
    let latest = 0;
    const read = async () => {
      latest += 1;
      const current = latest;
      const result = await readModifiedTimes(folders);
      if (current === latest) setModifiedTimes(result);
    };

    void read();
    window.addEventListener("focus", read);

    return () => {
      latest += 1;
      window.removeEventListener("focus", read);
    };
  }, [folders, isActive]);

  return modifiedTimes;
};

export default useModifiedTimes;

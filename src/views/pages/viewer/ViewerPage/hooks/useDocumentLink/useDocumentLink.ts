import { useEffect } from "react";

import { useFolderStore } from "@libs/features/folder";
import { documentLinkHash, readDocumentLink, resolveDocumentLink, useViewerStore } from "@libs/features/viewer";

// 주소를 열린 문서에 맞춘다. 아직 못 연 링크는 지우지 않는다.
// 값은 스토어에서 바로 읽는다 — 같은 때에 도는 다른 effect 가 방금 바꾼 값을 옛 값으로 덮지 않게
const syncAddress = () => {
  const { pendingLink, selectedDocument } = useViewerStore.getState();
  const { isRestored, folders } = useFolderStore.getState();
  if (!isRestored || pendingLink) return;

  const hash = documentLinkHash(folders, selectedDocument);
  if (hash === window.location.hash) return;

  window.history.replaceState(null, "", hash || window.location.pathname + window.location.search);
};

/** 문서 링크(#doc=…)로 들어오면 그 문서를 열고, 그 뒤로는 주소를 열린 문서에 맞춘다 (결정 RL-A5) */
const useDocumentLink = () => {
  const isRestored = useFolderStore(state => state.isRestored);
  const folders = useFolderStore(state => state.folders);
  const pendingLink = useViewerStore(state => state.pendingLink);
  const selectedDocument = useViewerStore(state => state.selectedDocument);
  const openLink = useViewerStore(state => state.openLink);
  const selectDocument = useViewerStore(state => state.selectDocument);

  // 주소에서 링크를 읽는다 — 처음 한 번, 그리고 열린 탭에서 주소만 바뀌었을 때
  useEffect(() => {
    const readLink = () => {
      const link = readDocumentLink(window.location.hash);
      if (link) openLink(link);
      // 열린 탭에서 주소의 # 뒤를 지웠을 때도 열린 문서로 되돌린다
      else syncAddress();
    };

    readLink();
    window.addEventListener("hashchange", readLink);

    return () => window.removeEventListener("hashchange", readLink);
  }, [openLink]);

  // 문서를 찾으면 연다. 못 찾으면 링크를 들고 기다린다 — 폴더를 추가하거나 다시 연결해 목록이 바뀌면 다시 찾는다
  useEffect(() => {
    if (!isRestored || !pendingLink) return;

    const target = resolveDocumentLink(folders, pendingLink);
    if (target.kind === "found") selectDocument(target.location);
  }, [isRestored, folders, pendingLink, selectDocument]);

  useEffect(() => {
    syncAddress();
  }, [isRestored, folders, pendingLink, selectedDocument]);
};

export default useDocumentLink;

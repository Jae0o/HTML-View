import { useEffect } from "react";

import { findDocument, useFolderStore } from "@libs/features/folder";
import { useViewerStore } from "@libs/features/viewer";

const DEFAULT_TITLE = "0Docs";

/** 브라우저 탭 이름을 열린 문서 이름으로 바꾼다 — 열린 문서가 없으면 「0Docs」 */
const useDocumentTitle = () => {
  const selectedDocument = useViewerStore(state => state.selectedDocument);
  const name = useFolderStore(state => selectedDocument && findDocument(state.folders, selectedDocument)?.name);

  useEffect(() => {
    document.title = name ?? DEFAULT_TITLE;
  }, [name]);
};

export default useDocumentTitle;

import { DocumentActions, DocumentList, HelpDialog, ViewerBody } from "@views/containers/viewer";
import { ViewerLayout } from "@views/layouts";

import { useDocumentLink, useDocumentTitle, useFolderAutoRefresh, useRestoreFolders } from "./hooks";

/** 뷰어 화면 */
const ViewerPage = () => {
  useRestoreFolders();
  useFolderAutoRefresh();
  useDocumentLink();
  useDocumentTitle();

  return (
    <>
      <ViewerLayout
        actions={<DocumentActions />}
        floating={<DocumentList />}
      >
        <ViewerBody />
      </ViewerLayout>
      <HelpDialog />
    </>
  );
};

export default ViewerPage;

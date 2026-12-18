/** 등록 폴더 바로 아래에 있는 문서를 묶는 줄의 이름 */
export const ROOT_FOLDER_LABEL = "최상위";

/** 등록 폴더 안에 보일 문서가 없을 때 — all 두 형식 다 켬 · html HTML 만 · md MD 만 */
export const EMPTY_FOLDER_LABEL = { all: "문서 없음", html: "HTML 문서 없음", md: "MD 문서 없음" } as const;

/** 최근 탭에 보이는 폴더 수 (결정 RL-A4) */
export const RECENT_FOLDER_LIMIT = 20;

/** 줄 오른쪽 버튼을 평소에는 감추고, 줄에 마우스를 올리거나 버튼에 포커스가 가면 보인다. 터치 화면에서는 늘 보인다 */
export const ROW_ACTION_REVEAL_CLASS =
  "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100";

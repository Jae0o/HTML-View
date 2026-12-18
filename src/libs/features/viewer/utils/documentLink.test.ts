import type { RegisteredFolder } from "@libs/features/folder";

import type { PendingLink } from "../types";
import { documentLinkHash, readDocumentLink, resolveDocumentLink } from "./documentLink";

import { describe, expect, it } from "vitest";

const folder = (id: string, realName: string, files: Record<string, string[]>, status = "connected") =>
  ({
    id,
    name: `${realName} 바꾼 이름`,
    handle: { name: realName },
    status,
    htmlFolders: Object.entries(files).map(([path, fileNames]) => ({
      path,
      documents: fileNames.map(fileName => ({ name: fileName, fileName, handle: {} })),
    })),
  }) as unknown as RegisteredFolder;

const link = (path: string, previous: PendingLink["previous"] = null): PendingLink => ({ path, previous });

const DOCS = folder("a", "html-docs", { "html-view / 012": ["결정 보조.html"], "": ["개요.md"] });

describe("readDocumentLink", () => {
  it("문서 링크면 경로를 풀어 주고, 조각만 바꿔 쓴 주소 · 통째로 바꿔 쓴 주소를 모두 읽는다", () => {
    expect(readDocumentLink("#doc=html-docs/%EA%B2%B0%EC%A0%95%20a.html")).toBe("html-docs/결정 a.html");
    expect(readDocumentLink("#doc=html-docs%2Fa.html")).toBe("html-docs/a.html");
  });

  it("문서 링크가 아니거나 비었으면 null, 잘못 바꿔 쓴 주소면 글자 그대로 준다", () => {
    expect(readDocumentLink("")).toBeNull();
    expect(readDocumentLink("#end")).toBeNull();
    expect(readDocumentLink("#doc=")).toBeNull();
    expect(readDocumentLink("#doc=docs/100%.html")).toBe("docs/100%.html");
  });
});

describe("documentLinkHash", () => {
  it("실제 폴더 이름부터 쓰고, 다시 읽으면 같은 문서를 찾는다", () => {
    const location = { folderId: "a", path: "html-view / 012", fileName: "결정 보조.html" };
    const hash = documentLinkHash([DOCS], location);

    expect(hash).toBe(`#doc=html-docs/html-view/012/${encodeURIComponent("결정 보조.html")}`);
    expect(resolveDocumentLink([DOCS], link(readDocumentLink(hash) ?? ""))).toEqual({ kind: "found", location });
  });

  it("고른 문서가 없거나 그 폴더가 등록 해제됐으면 빈 글자다", () => {
    expect(documentLinkHash([DOCS], null)).toBe("");
    expect(documentLinkHash([DOCS], { folderId: "gone", path: "", fileName: "개요.md" })).toBe("");
  });
});

describe("resolveDocumentLink", () => {
  it("등록 폴더보다 위에서 시작하는 경로에서도 찾는다", () => {
    const project = folder("p", "HTML-View", { ".claude / docs": ["README.md"] });

    expect(resolveDocumentLink([DOCS, project], link("Develop/HTML-View/.claude/docs/README.md"))).toEqual({
      kind: "found",
      location: { folderId: "p", path: ".claude / docs", fileName: "README.md" },
    });
    expect(resolveDocumentLink([DOCS], link("/html-docs/개요.md")).kind).toBe("found");
  });

  it("한글 자모가 풀려 저장된 이름도 찾고, 자리는 목록에 있는 값 그대로 준다", () => {
    const path = "가나 / 다라".normalize("NFD");
    const fileName = "결과.html".normalize("NFD");
    const decomposed = folder("n", "문서".normalize("NFD"), { [path]: [fileName] });

    expect(resolveDocumentLink([decomposed], link("문서/가나/다라/결과.html"))).toEqual({
      kind: "found",
      location: { folderId: "n", path, fileName },
    });
  });

  it("이름이 같은 자리가 여럿이면 문서가 실제로 있는 쪽을 고른다", () => {
    const outer = folder("outer", "docs", { 다른: ["a.html"] });
    const inner = folder("inner", "docs", { "": ["a.html"] });

    expect(resolveDocumentLink([outer, inner], link("docs/x/docs/a.html"))).toMatchObject({
      kind: "found",
      location: { folderId: "inner", path: "" },
    });
  });

  it("전에 보던 문서를 가리키면 실제 이름이 같은 다른 폴더가 있어도, 그 폴더가 끊겼어도 그 문서다", () => {
    const first = folder("first", "docs", { "": ["README.md"] });
    const second = folder("second", "docs", {}, "disconnected");
    const previous = { folderId: "second", path: "", fileName: "README.md" };

    expect(resolveDocumentLink([first, second], link("docs/README.md", previous))).toEqual({
      kind: "found",
      location: previous,
    });
    expect(resolveDocumentLink([first], link("docs/README.md", previous))).toMatchObject({
      kind: "found",
      location: { folderId: "first" },
    });
  });

  it("문서를 못 찾으면 — 끊긴 폴더 · 문서 없음 · 등록되지 않은 폴더 순이다", () => {
    const lost = folder("lost", "html-docs", {}, "disconnected");

    expect(resolveDocumentLink([DOCS, lost], link("html-docs/없음.html"))).toEqual({
      kind: "disconnected",
      folderId: "lost",
    });
    expect(resolveDocumentLink([DOCS], link("html-docs/없음.html"))).toEqual({ kind: "missing", folderId: "a" });
    expect(resolveDocumentLink([DOCS], link("other/a.html"))).toEqual({ kind: "unregistered" });
    expect(resolveDocumentLink([], link("a.html"))).toEqual({ kind: "unregistered" });
  });
});

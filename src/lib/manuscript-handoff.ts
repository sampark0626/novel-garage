/**
 * 집필실(/novel/[slug]/write)에서 쓰던 회차를 원고지 변환실(/manuscript)로
 * 넘겨줄 때 쓰는 sessionStorage 헬퍼입니다. 브라우저에서만 호출하세요.
 */

const MANUSCRIPT_IMPORT_KEY = "novel-garage-manuscript-import";

export interface ManuscriptImport {
  title: string;
  author: string | null;
  body: string;
  /** 안내 문구에 쓰는 출처 이름 (예: "은하철도의 작은 정비소 3화") */
  label: string;
}

export function stashManuscriptImport(data: ManuscriptImport): void {
  try {
    window.sessionStorage.setItem(MANUSCRIPT_IMPORT_KEY, JSON.stringify(data));
  } catch {
    // 저장 공간이 없으면 변환실에서 직접 붙여 넣도록 둡니다.
  }
}

export function peekManuscriptImport(): ManuscriptImport | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(MANUSCRIPT_IMPORT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ManuscriptImport>;
    if (typeof parsed.body !== "string") return null;
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      author: typeof parsed.author === "string" ? parsed.author : null,
      body: parsed.body,
      label: typeof parsed.label === "string" ? parsed.label : "집필실 원고",
    };
  } catch {
    return null;
  }
}

export function clearManuscriptImport(): void {
  try {
    window.sessionStorage.removeItem(MANUSCRIPT_IMPORT_KEY);
  } catch {
    // 무시
  }
}

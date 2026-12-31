import { describe, expect, it } from "vitest";
import {
  capSearchQueryDraft,
  getSearchQueryIssue,
  getValidatedSearchQuery,
  isSearchQueryDraftValid,
  isSearchQueryDraftWellFormed,
  isSearchQuerySubmittable,
  resolveSearchQuerySubmitAttempt,
  SEARCH_QUERY_MAX_LENGTH,
  toSearchQueryFromName,
  trimSearchQueryDraft,
} from "./sanitize-search-query";

describe("sanitize-search-query", () => {
  it("입력 중에는 IME 조합용 자모를 유지하고 길이만 제한한다", () => {
    expect(capSearchQueryDraft("ㄱ")).toBe("ㄱ");
    expect(capSearchQueryDraft("ㄱㅏ")).toBe("ㄱㅏ");
    expect(capSearchQueryDraft("코엑스😀")).toBe("코엑스😀");
  });

  it("입력 중 단일 공백은 유지하고 trim은 blur·제출 시에만 적용한다", () => {
    expect(capSearchQueryDraft("강남 ")).toBe("강남 ");
    expect(getSearchQueryIssue("강남 ")).toBeNull();
    expect(getValidatedSearchQuery("강남 ")).toBe("강남");
    expect(getSearchQueryIssue("강남 역")).toBeNull();
  });

  it("검증 시 trim하고 통과하면 trim된 검색어를 반환한다", () => {
    expect(trimSearchQueryDraft("  강남역  ")).toBe("강남역");
    expect(getValidatedSearchQuery("  강남역  ")).toBe("강남역");
    expect(isSearchQueryDraftValid("  강남역  ")).toBe(true);
    expect(resolveSearchQuerySubmitAttempt("  강남역  ")).toEqual({
      ok: true,
      query: "강남역",
    });
    expect(capSearchQueryDraft("  강남역  ")).toBe("  강남역  ");
  });

  it("well-formed 검사는 trim된 문자열 기준으로 형식만 판별한다", () => {
    expect(isSearchQueryDraftWellFormed("가")).toBe(true);
    expect(isSearchQueryDraftWellFormed("강남")).toBe(true);
    expect(isSearchQueryDraftWellFormed("강남 역")).toBe(true);
    expect(isSearchQueryDraftWellFormed("COEX 코엑스 123")).toBe(true);
    expect(isSearchQueryDraftWellFormed("北京")).toBe(true);
    expect(isSearchQueryDraftWellFormed("とうきょう")).toBe(true);
    expect(isSearchQueryDraftWellFormed("강ㄴ")).toBe(true);
    expect(isSearchQueryDraftWellFormed("강ㄴ남")).toBe(true);
    expect(isSearchQueryDraftWellFormed("강남  역")).toBe(false);
    expect(isSearchQueryDraftWellFormed("강남!")).toBe(false);
    expect(isSearchQueryDraftWellFormed("ㄱ")).toBe(false);
    expect(isSearchQueryDraftWellFormed("ㄱ ㄴ")).toBe(false);
    expect(isSearchQueryDraftWellFormed("ㄱㄴㄷ")).toBe(false);
    expect(isSearchQueryDraftWellFormed("ㄱㅏ")).toBe(false);
    expect(isSearchQueryDraftWellFormed("!!!")).toBe(false);
  });

  it("장소명에 쓰이는 일부 특수문자를 허용한다", () => {
    expect(isSearchQueryDraftWellFormed("스타필드(코엑스몰)")).toBe(true);
    expect(isSearchQueryDraftWellFormed("L'atelier")).toBe(true);
    expect(isSearchQueryDraftWellFormed("‘강남역’")).toBe(true);
    expect(isSearchQueryDraftWellFormed("A-B.C & D")).toBe(true);
    expect(isSearchQueryDraftWellFormed('강남 "역"')).toBe(false);
    expect(isSearchQueryDraftWellFormed("강남역 1, 12번 출구")).toBe(true);
    expect(isSearchQueryDraftWellFormed("B1층 E/S #3,4")).toBe(true);
    expect(isSearchQueryDraftWellFormed("환승(2→7)통로")).toBe(true);
    expect(isSearchQueryDraftWellFormed("鍾路3街駅1、2番出口（周辺）")).toBe(
      true,
    );
    expect(isSearchQueryDraftWellFormed("T-Locker — Line 1 (26–34)")).toBe(
      true,
    );
  });

  it("기호만 있는 검색어는 받지 않는다", () => {
    expect(getSearchQueryIssue("#")).toBe("invalid-format");
    expect(getSearchQueryIssue(", /")).toBe("invalid-format");
    expect(getSearchQueryIssue("-")).toBe("invalid-format");
    expect(getSearchQueryIssue("#3")).toBeNull();
  });

  it("1글자 완성형 검색어와 초성검색·형식 오류를 구분한다", () => {
    expect(getSearchQueryIssue("")).toBeNull();
    expect(getSearchQueryIssue("가")).toBeNull();
    expect(getValidatedSearchQuery("가")).toBe("가");
    expect(getSearchQueryIssue("!")).toBe("invalid-format");
    expect(getSearchQueryIssue("강남")).toBeNull();
    expect(getSearchQueryIssue("강남!")).toBe("invalid-format");
    expect(getSearchQueryIssue("강ㄴ")).toBeNull();
    expect(getSearchQueryIssue("강ㄴ남")).toBeNull();
    expect(getValidatedSearchQuery("강ㄴ남")).toBe("강ㄴ남");
    expect(getSearchQueryIssue("!!!")).toBe("invalid-format");
    expect(getSearchQueryIssue("ㄱㅏ")).toBe("invalid-format");
    expect(getSearchQueryIssue("ㄱㄴ")).toBe("invalid-format");
    expect(getSearchQueryIssue("ㄱ ㄴ")).toBe("invalid-format");
    expect(getSearchQueryIssue("ㅎㅇㄷ")).toBe("invalid-format");
  });

  it("공백만 있는 draft는 유효하지 않다", () => {
    expect(getValidatedSearchQuery("   ")).toBeNull();
    expect(isSearchQuerySubmittable("   ")).toBe(false);
    expect(resolveSearchQuerySubmitAttempt("   ")).toEqual({
      ok: false,
      reason: "invalid-format",
    });
  });

  it("규칙을 통과한 draft만 자동완성·제출 가능하다", () => {
    expect(isSearchQueryDraftValid("강남")).toBe(true);
    expect(isSearchQueryDraftValid("가")).toBe(true);
    expect(isSearchQueryDraftValid("강ㄴ남")).toBe(true);
    expect(isSearchQueryDraftValid("강남!")).toBe(false);
    expect(isSearchQuerySubmittable("ㄱㄴ")).toBe(false);
    expect(isSearchQuerySubmittable("강남!")).toBe(false);
    expect(isSearchQuerySubmittable("강남")).toBe(true);
    expect(SEARCH_QUERY_MAX_LENGTH).toBe(30);
  });

  it("최대 30자까지만 유지한다", () => {
    const longQuery = "가".repeat(SEARCH_QUERY_MAX_LENGTH + 5);
    expect(capSearchQueryDraft(longQuery)).toHaveLength(
      SEARCH_QUERY_MAX_LENGTH,
    );
  });

  it("제출 시도는 유효한 검색어만 통과시키고 화면 입력값은 바꾸지 않는다", () => {
    expect(resolveSearchQuerySubmitAttempt("!!!")).toEqual({
      ok: false,
      reason: "invalid-format",
    });
    expect(resolveSearchQuerySubmitAttempt("가")).toEqual({
      ok: true,
      query: "가",
    });
    expect(resolveSearchQuerySubmitAttempt("강남!")).toEqual({
      ok: false,
      reason: "invalid-format",
    });
    expect(resolveSearchQuerySubmitAttempt("ㄱㄴ")).toEqual({
      ok: false,
      reason: "invalid-format",
    });
    expect(resolveSearchQuerySubmitAttempt("강ㄴ남")).toEqual({
      ok: true,
      query: "강ㄴ남",
    });
    expect(resolveSearchQuerySubmitAttempt("강남")).toEqual({
      ok: true,
      query: "강남",
    });
  });
});

describe("toSearchQueryFromName", () => {
  it("검색어로 쓸 수 있는 이름은 그대로 쓴다", () => {
    expect(toSearchQueryFromName("강남역 4번 출구 보관함")).toBe(
      "강남역 4번 출구 보관함",
    );
  });

  it("이름에 든 기호를 그대로 둔다", () => {
    for (const name of [
      "홍대입구역 3, 4번 출구 B2층",
      "강남역 4번 출구 B1층 E/S #3,4 하단",
    ]) {
      expect(toSearchQueryFromName(name)).toBe(name);
    }
  });

  it("연속 공백은 하나로 줄인다", () => {
    expect(toSearchQueryFromName("Daebang  Exit 7")).toBe("Daebang Exit 7");
    expect(toSearchQueryFromName("サンボン\u00a0\u00a0 1,2番出口")).toBe(
      "サンボン 1,2番出口",
    );
  });

  it("받지 않는 글자를 만나면 그 앞까지만 쓴다", () => {
    expect(toSearchQueryFromName("Chungmuro \u200bStation Exit 1")).toBe(
      "Chungmuro",
    );
    expect(toSearchQueryFromName("★강남역")).toBeNull();
  });

  it("기호가 든 이름이 길이를 넘어도 이름의 앞부분이다", () => {
    const name = "종로3가역 10, 11, 12, 13번 출구 표 내는 곳 주변";
    const query = toSearchQueryFromName(name);

    expect(query).toBe("종로3가역 10, 11, 12, 13번 출구 표 내는");
    expect(name.startsWith(query ?? "없음")).toBe(true);
  });

  it("길이를 넘으면 자르고 끝의 공백을 지운다", () => {
    const name = `${"가".repeat(29)} 나다라`;
    expect(toSearchQueryFromName(name)).toBe("가".repeat(29));
  });

  it("남는 글자가 없으면 null 이다", () => {
    expect(toSearchQueryFromName("###")).toBeNull();
    expect(toSearchQueryFromName("")).toBeNull();
  });
});

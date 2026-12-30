import { describe, expect, it } from "vitest";
import {
  buildLegalReturnSearch,
  parseLegalReturnSearch,
} from "./legal-return-search";

describe("legal-return-search", () => {
  it("returnTo와 step=2 search를 파싱한다", () => {
    expect(parseLegalReturnSearch({ returnTo: "/report", step: "2" })).toEqual({
      returnTo: "/report",
      step: 2,
    });
  });

  it("외부 URL returnTo는 무시한다", () => {
    expect(
      parseLegalReturnSearch({ returnTo: "https://evil.example", step: "2" }),
    ).toEqual({});
  });

  it("거른 외부 URL 을 라우터가 되살리지 못하게 키를 남긴다", () => {
    const raw = { returnTo: "https://evil.example", step: "2" };

    // 라우터는 검증 전 값 위에 검증 결과를 덮어쓴다.
    expect({ ...raw, ...parseLegalReturnSearch(raw) }).toStrictEqual({
      returnTo: undefined,
      step: undefined,
    });
  });

  it("buildLegalReturnSearch는 step 2일 때만 step을 포함한다", () => {
    expect(buildLegalReturnSearch("/report", 2)).toEqual({
      returnTo: "/report",
      step: 2,
    });
    expect(buildLegalReturnSearch("/report")).toEqual({
      returnTo: "/report",
    });
  });
});

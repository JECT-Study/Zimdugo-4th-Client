import { describe, expect, it } from "vitest";
import { resolveMapEscapeAction } from "./map-escape-action";

const NOTHING_OPEN = {
  isSearchOpen: false,
  isPinCardOpen: false,
  isFilterOpen: false,
  isDetailOpen: false,
};

describe("resolveMapEscapeAction", () => {
  it("닫을 것이 없으면 아무것도 고르지 않는다", () => {
    expect(resolveMapEscapeAction(NOTHING_OPEN)).toBeNull();
  });

  it("상세 위에 검색이 열려 있으면 검색만 닫는다", () => {
    expect(
      resolveMapEscapeAction({
        ...NOTHING_OPEN,
        isSearchOpen: true,
        isDetailOpen: true,
      }),
    ).toBe("closeSearch");
  });

  it("필터가 열린 채 핀 카드가 떠 있으면 카드를 먼저 닫는다", () => {
    expect(
      resolveMapEscapeAction({
        ...NOTHING_OPEN,
        isPinCardOpen: true,
        isFilterOpen: true,
      }),
    ).toBe("closePinCard");
  });

  it("하나만 열려 있으면 그것을 닫는다", () => {
    expect(
      resolveMapEscapeAction({ ...NOTHING_OPEN, isFilterOpen: true }),
    ).toBe("closeFilter");
    expect(
      resolveMapEscapeAction({ ...NOTHING_OPEN, isDetailOpen: true }),
    ).toBe("closeDetail");
  });
});

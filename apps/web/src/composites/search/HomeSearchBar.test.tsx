// @vitest-environment jsdom

import { m, setLanguageTag } from "@repo/i18n";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// jsdom 은 CSS 를 계산하지 않아 스타일 확인이 끝나지 않는다. 확인된 뒤의 화면만 본다.
vi.mock("#/shared/ui/useStyleReadyProbe", () => ({
  useStyleReadyProbe: () => ({
    isStyleReady: true,
    isStyleVerified: true,
    isStyleTimedOut: false,
  }),
}));

import { HomeSearchBar } from "./HomeSearchBar";

beforeEach(() => setLanguageTag("ko"));
afterEach(cleanup);

describe("HomeSearchBar", () => {
  it("포커스만 받아서는 열리지 않고 눌러야 열린다", () => {
    const onOpenSearch = vi.fn();
    render(<HomeSearchBar onOpenSearch={onOpenSearch} />);
    const trigger = screen.getByRole("button", { name: m.search_input_aria() });

    trigger.focus();
    expect(document.activeElement).toBe(trigger);
    expect(onOpenSearch).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    expect(onOpenSearch).toHaveBeenCalledTimes(1);
  });

  it("검색 중이면 지금 검색어를 보여 주고 이름에도 담는다", () => {
    render(
      <HomeSearchBar
        onOpenSearch={vi.fn()}
        searchQuery="강남역"
        isSearchContextActive
      />,
    );

    const trigger = screen.getByRole("button", {
      name: `${m.search_input_aria()}, 강남역`,
    });
    expect(trigger.textContent).toBe("강남역");
  });
});

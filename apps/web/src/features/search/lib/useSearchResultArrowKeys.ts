import { type RefObject, useEffect } from "react";
import { moveSearchOptionFocus } from "./move-search-option-focus";

/** 결과 목록 위의 검색창. 목록과 다른 카드에 있어 속성으로 찾는다. */
const SEARCH_TRIGGER_SELECTOR = "[data-search-trigger] > button";

/**
 * 검색 결과를 ↑↓ 로 오간다.
 *
 * 창에서 듣는다. 검색을 막 끝냈을 때는 포커스가 목록 밖에 있어, 목록에만 걸면 첫 ↓ 를
 * 듣지 못한다. 상세 카드처럼 목록이 아닌 곳에 포커스가 있으면 끼어들지 않는다.
 */
export const useSearchResultArrowKeys = (
  listRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
) => {
  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      if (event.defaultPrevented || event.isComposing) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      if (!listRef.current) return;

      const trigger = document.querySelector<HTMLElement>(
        SEARCH_TRIGGER_SELECTOR,
      );
      if (moveSearchOptionFocus(listRef.current, event.key, trigger)) {
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [listRef, isEnabled]);
};

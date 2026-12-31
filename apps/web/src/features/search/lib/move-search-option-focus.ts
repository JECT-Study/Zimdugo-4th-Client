/** 방향키로 오갈 수 있는 검색 항목(자동완성·최근 검색어·검색 결과)에 다는 속성. */
const SEARCH_OPTION_SELECTOR = "[data-search-option]";

/**
 * 시작 자리와 그 아래 항목 사이에서 포커스를 한 칸 옮긴다. 옮겼으면 true.
 *
 * 시작 자리는 목록 위의 검색창이다. 거기서 ↓ 는 첫 항목으로, 첫 항목에서 ↑ 는 시작
 * 자리로 간다. 끝에서는 멈춘다.
 * 포커스를 실제로 옮기므로 Enter 로 고르는 일은 항목 버튼이 스스로 한다.
 */
export const moveSearchOptionFocus = (
  root: HTMLElement,
  key: "ArrowDown" | "ArrowUp",
  entry: HTMLElement | null = root.querySelector("input"),
): boolean => {
  const options = [
    ...root.querySelectorAll<HTMLElement>(SEARCH_OPTION_SELECTOR),
  ];
  const stops = entry ? [entry, ...options] : options;
  const { activeElement } = document;
  const currentIndex = stops.findIndex((stop) => stop === activeElement);

  // 검색을 확정하면 입력창이 사라져 포커스가 어디에도 없다. ↓ 로 바로 목록에 들어간다.
  const isFocusLost = activeElement === null || activeElement === document.body;
  // 삭제·뒤로 버튼처럼 항목이 아닌 곳에서는 끼어들지 않는다.
  if (currentIndex === -1 && !(isFocusLost && key === "ArrowDown")) {
    return false;
  }

  const next =
    currentIndex === -1
      ? options[0]
      : stops[currentIndex + (key === "ArrowDown" ? 1 : -1)];
  if (!next) return false;

  next.focus();
  return true;
};

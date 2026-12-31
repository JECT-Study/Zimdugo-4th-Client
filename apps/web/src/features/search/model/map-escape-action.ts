export type MapEscapeAction =
  | "closeSearch"
  | "closePinCard"
  | "closeFilter"
  | "closeDetail";

interface ResolveMapEscapeActionOptions {
  isSearchOpen: boolean;
  isPinCardOpen: boolean;
  isFilterOpen: boolean;
  isDetailOpen: boolean;
}

/**
 * 데스크톱 지도 화면에서 Esc 가 닫을 것. 겹쳐 있으면 맨 위 하나만 고른다.
 *
 * 검색 결과 목록은 닫지 않는다. 목록은 떠 있는 겹이 아니라 지금 보고 있는 화면이라,
 * Esc 를 한 번 더 눌렀다고 검색 결과를 잃으면 안 된다.
 */
export const resolveMapEscapeAction = ({
  isSearchOpen,
  isPinCardOpen,
  isFilterOpen,
  isDetailOpen,
}: ResolveMapEscapeActionOptions): MapEscapeAction | null => {
  if (isSearchOpen) return "closeSearch";
  if (isPinCardOpen) return "closePinCard";
  if (isFilterOpen) return "closeFilter";
  if (isDetailOpen) return "closeDetail";
  return null;
};

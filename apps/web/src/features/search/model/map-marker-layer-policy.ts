import {
  type AppMapContext,
  type MapDetailBack,
  type SearchDetailBackTarget,
  type SheetModeForContext,
  shouldShowIdleMarkers,
  shouldShowSearchMarkers,
} from "./sheet-session";

export type MapMarkerLayerKind =
  | "idle"
  | "search"
  | "mapPlace"
  | "selectedMapDetail";

export const resolveMapMarkerLayer = ({
  context,
  sheetMode,
  isSearchCoveringMap,
  searchDetailBack,
  mapDetailBack,
  hasSelectedMapPin,
  selectedMapDetailPinCount,
}: {
  context: AppMapContext;
  sheetMode: SheetModeForContext;
  /**
   * 검색 화면이 지도를 덮고 있는지. 모바일은 검색이 열리면 지도가 보이지 않아 핀을
   * 내린다. 데스크톱은 검색이 왼쪽 패널이라 지도가 그대로 보이니 핀을 남긴다.
   */
  isSearchCoveringMap: boolean;
  searchDetailBack: SearchDetailBackTarget | null;
  mapDetailBack: MapDetailBack | null;
  hasSelectedMapPin: boolean;
  selectedMapDetailPinCount: number;
}): MapMarkerLayerKind | null => {
  if (isSearchCoveringMap) {
    return null;
  }

  if (shouldShowIdleMarkers({ context, sheetMode })) {
    return "idle";
  }

  if (context === "map" && sheetMode === "idle" && hasSelectedMapPin) {
    return "idle";
  }

  if (shouldShowSearchMarkers({ context, sheetMode, searchDetailBack })) {
    return "search";
  }

  if (
    context === "map" &&
    (sheetMode === "list" ||
      sheetMode === "filter" ||
      (sheetMode === "detail" && mapDetailBack === "placeList"))
  ) {
    return "mapPlace";
  }

  if (
    context === "map" &&
    sheetMode === "detail" &&
    mapDetailBack === "idle" &&
    hasSelectedMapPin
  ) {
    return "idle";
  }

  if (
    context === "map" &&
    sheetMode === "detail" &&
    selectedMapDetailPinCount > 0
  ) {
    return "selectedMapDetail";
  }

  return null;
};

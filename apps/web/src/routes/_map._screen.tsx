import { languageTag, m } from "@repo/i18n";
import { Popup } from "@repo/ui/components/popup";
import { Snackbar } from "@repo/ui/components/snackbar";
import { useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  useMatches,
  useNavigate,
  useRouterState,
  useSearch,
} from "@tanstack/react-router";
import { useMotionTemplate, useMotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HomeHeader } from "#/composites/home/HomeHeader";
import { HomeMapControls } from "#/composites/home/HomeMapControls";
import { HomeMapMarkers } from "#/composites/home/HomeMapMarkers";
import {
  LOCKER_DETAIL_FULL_TOP_OFFSET,
  LockerDetailBottomSheet,
  type LockerDetailSheetLiveOffsetState,
  type LockerDetailSheetSnapStage,
  resolveDetailSheetVisibleHeight,
} from "#/composites/locker-detail/LockerDetailBottomSheet";
import { LockerDetailPreviewCard } from "#/composites/locker-detail/LockerDetailPreviewCard";
import { LockerPinCard } from "#/composites/locker-detail/LockerPinCard";
import { HomeSearchBar } from "#/composites/search/HomeSearchBar";
import { NavigationPlatformPopup } from "#/composites/search/NavigationPlatformPopup";
import {
  type SearchFilterAppliedState,
  SearchFilterBottomSheet,
} from "#/composites/search/SearchFilterBottomSheet";
import {
  resolveSearchListStageVisibleHeight,
  SearchListBottomSheet,
  type SearchListSheetSnapStage,
} from "#/composites/search/SearchListBottomSheet";
import { SearchOverlay } from "#/composites/search/SearchOverlay";
import type {
  SearchLockerResultItem,
  SearchPlaceResultItem,
  SearchResultItem,
} from "#/composites/search/search-list-model";
import {
  createLockerDetailFromAutocompleteItem,
  createLockerDetailFromHistoryEntry,
  createLockerDetailFromPin,
  createLockerDetailFromSearchItem,
  createLockerDetailPlaceholder,
} from "#/entities/locker/lib/create-locker-detail";
import type {
  LockerDetailItem,
  LockerDetailLoadState,
} from "#/entities/locker/model/locker-detail";
import { MapControlsSkeleton, useMapColorScheme } from "#/entities/map";
import { focusNaverMapOnCoordinates } from "#/entities/map/model/current-location";
import {
  clearHomeLocationRequestedInSession,
  hasRequestedHomeLocationInSession,
  markHomeLocationRequestedInSession,
} from "#/entities/map/model/home-location-request-session";
import { postLocationDiagnostic } from "#/entities/map/model/location-diagnostics";
import { resolveLocationRequestSettlement } from "#/entities/map/model/location-request-settlement";
import { useMapLocation } from "#/entities/map/model/MapLocationProvider";
import { useMapRuntime } from "#/entities/map/model/MapRuntimeProvider";
import {
  MapSelectionProvider,
  type MapSelectionValue,
} from "#/entities/map/model/MapSelectionProvider";
import { resolveMapAttachFocus } from "#/entities/map/model/map-attach-focus";
import {
  CLUSTER_FIT_BOUNDS_HORIZONTAL_PADDING_PX,
  focusNaverMapOnClusterBounds,
} from "#/entities/map/model/map-bounds";
import {
  createBottomMapInset,
  createMapInset,
} from "#/entities/map/model/map-inset";
import {
  getPinId,
  type LockerMarkerOffset,
} from "#/entities/map/model/map-marker";
import { applyFavoriteOverlayToPins } from "#/entities/map/model/map-pin-favorite";
import { DETAIL_FOCUS_ZOOM } from "#/entities/map/model/map-viewport-bootstrap";
import { useHasRequestedHomeLocationInSession } from "#/entities/map/model/useHomeLocationRequestSession";
import { useLocationIntent } from "#/entities/map/model/useLocationIntent";
import type {
  LocationData,
  LocationRequestOutcome,
} from "#/entities/map/model/useLocationTracking";
import { LOCKER_PINS_QUERY_KEY } from "#/entities/map/model/useLockerMarkers";
import { MapAnchoredOverlay } from "#/entities/map/ui/MapAnchoredOverlay";
import {
  MAP_CONTROL_FALLBACK_BOTTOM_PX,
  MAP_CONTROL_SHEET_GAP_PX,
  resolveMapControlTopReservedPx,
} from "#/entities/map/ui/map-control-stack-fallback";
import type { SearchAutocompleteItemData } from "#/entities/search";
import { useUser } from "#/entities/user/hooks/useUser";
import {
  postLockerIssueReport,
  toLockerIssueReportRequest,
} from "#/features/locker-correction/api/create-locker-issue-report";
import type { LockerCorrectionRequest } from "#/features/locker-correction/model/locker-correction-types";
import { useHasActiveLockerTimer } from "#/features/locker-timer/hooks/useActiveLockerTimer";
import { LOCKER_TIMER_MAP_CONTROL_HEIGHT_PX } from "#/features/locker-timer/ui/LockerTimerMapControl.css";
import { useWelcomeSnackbar } from "#/features/onboarding/hooks/useWelcomeSnackbar";
import { useFavoriteLockerSession } from "#/features/search/hooks/useFavoriteLockerSession";
import {
  LOCKER_DETAIL_QUERY_KEY,
  useLockerDetail,
} from "#/features/search/hooks/useLockerDetail";
import {
  useLockerSearch,
  usePlaceLockers,
} from "#/features/search/hooks/useSearch";
import { useSearchHistory } from "#/features/search/hooks/useSearchHistory";
import {
  applyFavoriteOverlayToLockerDetail,
  applyFavoriteOverlayToLockerItems,
  applyFavoriteOverlayToSearchResultItems,
} from "#/features/search/lib/apply-favorite-overlay";
import { hasNavigationDestination } from "#/features/search/lib/navigation-platform-links";
import {
  createLockerDeepLinkUrl,
  createLockerPinAt,
  createLockerShareText,
  type LockerDetailSnap,
} from "#/features/search/lib/open-locker-deep-link";
import {
  getSearchQueryIssue,
  getValidatedSearchQuery,
  resolveSearchQuerySubmitAttempt,
  trimSearchQueryDraft,
} from "#/features/search/lib/sanitize-search-query";
import {
  searchLockerItemsToPins,
  searchLockerItemToPin,
  searchResultItemsToPins,
} from "#/features/search/lib/search-result-pins";
import {
  toLockerSearchFilterParams,
  toPlaceLockersFilterParams,
} from "#/features/search/lib/to-locker-search-filter-params";
import {
  mergeDisplayLockerDetailWithPreviousDistance,
  mergeStoredLockerDetailWithPreviousDistance,
} from "#/features/search/model/locker-detail-display";
import { resolveMapEscapeAction } from "#/features/search/model/map-escape-action";
import { resolveMapMarkerLayer } from "#/features/search/model/map-marker-layer-policy";
import {
  resolveMapScreen,
  resolveParentMapScreen,
} from "#/features/search/model/map-screen";
import { toMapScreenKey } from "#/features/search/model/map-screen-history";
import {
  type MapScreenSearchParams,
  validateMapScreenSearch,
} from "#/features/search/model/map-screen-search";
import {
  getSearchBoundsBottomPadding,
  hasListUnderDetail,
  isDetailOverListScreen,
  resolveDetailFocusInsets,
} from "#/features/search/model/map-viewport-policy";
import {
  resolveSearchHistorySelectionQuery,
  type SearchHistoryEntry,
} from "#/features/search/model/search-history";
import {
  createKeywordSearchSelection,
  createLockerSearchSelection,
  createPlaceSearchSelection,
  type SearchSelectionState,
} from "#/features/search/model/search-selection";
import {
  parseLockerSearchParam,
  readSearchQueryParam,
  type SearchUrlParams,
  withLockerDetailParam,
  withoutLockerDetailParams,
  withoutSearchContextParams,
  withPlaceParam,
  withSearchQueryParam,
} from "#/features/search/model/search-url-state";
import {
  isRenderableSheetSession,
  resolveActivePlaceId,
  resolveSearchBarBackAction,
  shouldFetchKeywordSearch,
  shouldFetchPlaceLockers,
  shouldShowSearchListLoading,
} from "#/features/search/model/sheet-session";
import { useMapEntryInputs } from "#/features/search/model/useMapEntryInputs";
import { useMapScreenNavigation } from "#/features/search/model/useMapScreenNavigation";
import {
  DEFAULT_SEARCH_COORDINATES,
  useMapSheetSession,
} from "#/features/search/model/useMapSheetSession";
import { useSearchFilters } from "#/features/search/model/useSearchFilters";
import { useSheetStageSession } from "#/features/search/model/useSheetStageSession";
import {
  DesktopSettingsModalHost,
  useOpenDesktopSettings,
} from "#/features/settings/desktop/ui/DesktopSettingsModalHost";
import type {
  LockerBoundsRaw,
  LockerPinItemResponse,
} from "#/shared/api/lockers";
import { useDocumentTitle } from "#/shared/hooks/useDocumentTitle";
import { useEscapeKey } from "#/shared/hooks/useEscapeKey";
import { useIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { useIsHydrating } from "#/shared/hooks/useIsHydrating";
import { useIsomorphicLayoutEffect } from "#/shared/hooks/useIsomorphicLayoutEffect";
import { useLocationPermissionPopup } from "#/shared/hooks/useLocationPermissionPopup";
import { useSafeAreaInsetTop } from "#/shared/hooks/useSafeAreaInsetTop";
import {
  useViewportHeight,
  VIEWPORT_HEIGHT_FALLBACK_PX,
} from "#/shared/hooks/useViewportHeight";
import { BASE_LOCALE, normalizeLocale } from "#/shared/i18n/locales";
import { resolveMapObscuredLeftPx } from "#/shared/lib/app-chrome-layout";
import { useAuthStore } from "#/shared/store/authStore";
import { useSearchStore } from "#/shared/store/search";
import { mapSnackbarPositioner, pageWrapper } from "./-index.css";
import {
  resolveMapControlBottomPx,
  resolveVisibleSheetKind,
  shouldShowHomeSearchBar,
  shouldShowMapControls,
} from "./-map-control-visibility";
import { pickMapLoaderDetail } from "./-map-loader-detail";

/**
 * 서버·프리렌더에서 뷰포트 높이를 알 수 없을 때 쓰는 값.
 * 클라이언트 첫 렌더도 이 값으로 시작해야 하이드레이션이 어긋나지 않는다.
 */
/**
 * 시트가 없을 때 라이브 오프셋에 넣는 값.
 *
 * 어떤 뷰포트에서도 "시트가 차지하는 높이 0" 보다 아래를 가리켜, 컨트롤 위치
 * 식이 늘 기본 자리(clamp 하한)로 평가되게 한다. 뷰포트 높이를 쓰면 그 값이
 * 실제 화면보다 작을 때(측정 전 가정값 등) 컨트롤이 잠깐 떠오른다.
 */
const SHEET_OFFSET_NONE_PX = 1_000_000;

const DETAIL_FOCUS_MORPH_DURATION_MS = 800;
const DETAIL_SHEET_OPEN_AFTER_MORPH_DELAY_MS =
  DETAIL_FOCUS_MORPH_DURATION_MS + 40;

/**
 * 길찾기 팝업을 다시 열어도 되는 상세인지. 지금 주소의 보관함이어야 하고, 좌표가 아직
 * 없는 자리표시 상세면 열지 않는다(팝업이 목적지 없이 뜬다).
 */
const canOpenNavigationPopupFor = (
  detail: LockerDetailItem | null,
  lockerId: number | null,
) =>
  detail !== null &&
  detail.lockerId === lockerId &&
  hasNavigationDestination(detail);

const reloadForLocationRecovery = () => {
  window.location.reload();
};

/** 주소의 검색 값을 받아 다음 값을 돌려주는 함수. */
type SearchUrlUpdate = (search: SearchUrlParams) => SearchUrlParams;

type SelectMapPin = (
  pinType: "LOCKER" | "PLACE",
  id: number,
  pin?: LockerPinItemResponse,
  offset?: LockerMarkerOffset,
) => void;

/** 데스크톱에서 핀 위에 띄운 요약 카드. 주소에는 남기지 않는다. */
interface DesktopPinCardState {
  lockerId: number;
  pin: LockerPinItemResponse;
  offset: LockerMarkerOffset | null;
  /** "자세히 보기". 카드를 띄우기 전 원래 하던 핀 선택(상세 열기)을 이어 부른다. */
  openDetail: () => void;
}

/** openLockerId 계열 딥링크 파라미터를 걷어 낸다. */
const withoutOpenLockerParams = ({
  openLockerId: _openLockerId,
  detailSnap: _detailSnap,
  focusLat: _focusLat,
  focusLng: _focusLng,
  ...rest
}: SearchUrlParams) => rest;

/**
 * 홈·검색·장소·상세가 함께 쓰는 지도 화면.
 *
 * 경로를 더하지 않는 레이아웃 라우트다. 자식 라우트(`/`, `/search`,
 * `/places/$placeId`, `/lockers/$slug`)가 바뀌어도 이 화면은 그대로 마운트되어
 * 있어, 시트·검색 입력·선택한 핀 같은 상태를 잃지 않는다. 자식 라우트는 자기 경로의
 * 로더와 SEO 머리만 갖는다.
 */
export const Route = createFileRoute("/_map/_screen")({
  validateSearch: validateMapScreenSearch,
  component: IndexPage,
});

export function IndexPage() {
  const navigate = useNavigate();
  const search = (useSearch({ strict: false }) || {}) as MapScreenSearchParams;
  /*
   * 상세 라우트의 로더가 서버에서 가져온 상세. 이 화면은 자식 라우트의 위에 있어
   * 자기 로더 대신 매치 목록에서 꺼낸다.
   */
  const matches = useMatches();
  const loaderData = useMemo(
    () => ({ detail: pickMapLoaderDetail(matches) as LockerDetailItem | null }),
    [matches],
  );
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { data: user, isPending: isUserPending } = useUser(isAuthenticated);
  const {
    colorScheme: mapColorScheme,
    isColorSchemeResolved: isMapColorSchemeResolved,
    toggleColorScheme: toggleMapColorScheme,
  } = useMapColorScheme();
  // 로그인 여부는 쿠키에서 읽어 서버가 모른다. 하이드레이션 동안은 서버처럼 "모름"으로
  // 두고, 그 뒤에는 로그인했으면 프로필을 받을 때까지 기다린다.
  const isHydrating = useIsHydrating();
  const isProfileResolved =
    !isHydrating && (!isAuthenticated || !isUserPending);

  /*
   * 주소가 지시하는 첫 화면의 조건. 레이아웃도 같은 값을 봐야 해서 훅 하나로 뒀다.
   * 두 곳에서 따로 파생시키면 조건이 갈라진다.
   */
  const {
    lockerIdFromQuery,
    openLockerId,
    detailSnap,
    focusLat,
    focusLng,
    searchQueryFromUrl,
    placeIdFromUrl,
  } = useMapEntryInputs();
  /*
   * 어느 화면에 있어야 하는지는 주소가 정한다(#215). 지금 화면·돌아갈 곳·상세 아래
   * 깔린 목록을 전부 여기서 계산하고, 상태로 따로 들지 않는다.
   *
   * 화면을 바꾸는 길은 `mapScreenNavigation` 하나다. 상태를 바꾸고 주소를 따라
   * 쓰는 대신 주소를 바꾸면 화면이 따라온다.
   */
  const mapScreenParams = useMemo(
    () => ({
      searchQuery: readSearchQueryParam(searchQueryFromUrl),
      placeId: placeIdFromUrl,
      lockerId: openLockerId,
    }),
    [openLockerId, placeIdFromUrl, searchQueryFromUrl],
  );
  const mapScreen = useMemo(
    () => resolveMapScreen(mapScreenParams),
    [mapScreenParams],
  );
  const {
    context,
    listKind,
    searchPlaceId,
    mapPlaceId,
    searchDetailBack,
    mapDetailBack,
  } = mapScreen;
  const activeLockerId = mapScreen.lockerId ?? null;
  const mapScreenNavigation = useMapScreenNavigation();
  const handledOpenLockerIdRef = useRef<number | null>(null);
  const pinSelectedInAppRef = useRef(false);
  const pendingDeepLinkFocusPinRef = useRef<LockerPinItemResponse | null>(null);
  /** 딥링크 상세 카메라를 이미 맞춘 보관함. 지도를 다시 만들어도 되풀이하지 않는다. */
  const focusedDeepLinkLockerIdRef = useRef<number | undefined>(undefined);
  /** 검색 범위를 이미 맞춘 조건. 지도를 다시 만들었다는 이유만으로 되풀이하지 않는다. */
  const fittedSearchBoundsRef = useRef<string | null>(null);
  const [lockerDetailOpensFull, setLockerDetailOpensFull] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [lockerDetailAnimatesOnMount, setLockerDetailAnimatesOnMount] =
    useState(false);
  const [lockerDetailQueryOrigin, setLockerDetailQueryOrigin] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const queryClient = useQueryClient();
  const favoriteSession = useFavoriteLockerSession();
  const flushFavoriteChangesRef = useRef(favoriteSession.flush);
  flushFavoriteChangesRef.current = favoriteSession.flush;

  const flushInFlightRef = useRef<Promise<void> | null>(null);

  const flushLockerSheetMutations = useCallback(async () => {
    if (flushInFlightRef.current) {
      return flushInFlightRef.current;
    }

    const flushPromise = Promise.allSettled([
      flushFavoriteChangesRef.current(),
    ]).then(() => undefined);

    flushInFlightRef.current = flushPromise.finally(() => {
      flushInFlightRef.current = null;
    });

    return flushInFlightRef.current;
  }, []);
  const isSearchOpen = useSearchStore((state) => state.isSearchOpen);
  const setIsSearchOpen = useSearchStore((state) => state.setIsSearchOpen);
  /*
   * 확정된 검색어. 주소의 `q` 가 원본이다.
   *
   * 예전에는 스토어에도 같은 값을 두고 둘을 이펙트로 맞췄다. 원본이 둘이면 한쪽만
   * 바뀐 순간이 생기고, 그 사이를 메우는 동기화 코드가 늘어난다.
   */
  const effectiveSearchQuery = searchQueryFromUrl ?? "";
  /*
   * 지도는 `_map` 레이아웃이 쥔다(#215 의 1-3). 이 화면은 읽고, 카메라에 명령하고,
   * 다시 만들어 달라고 부탁하고, 누름을 들을 뿐이다.
   */
  const {
    map: mapInstance,
    isLoading: isMapLoading,
    hasError: hasMapError,
    camera: mapCamera,
    initialCamera: mapBootstrap,
    remount: remountMap,
    subscribeMapPress,
  } = useMapRuntime();

  /*
   * 콜백 열댓 군데가 "지금 지도"를 동기로 읽는다. 그 자리들이 의존성 배열까지 함께
   * 바뀌지 않도록 렌더마다 갱신하는 거울을 둔다. 소유는 여전히 레이아웃에 있고
   * 이쪽은 마지막 렌더의 지도를 비출 뿐이다.
   */
  const mapInstanceRef = useRef<naver.maps.Map | null>(null);
  mapInstanceRef.current = mapInstance;
  const isCameraCenteredRef = useRef(false);
  const didApplyInitialGpsCenterRef = useRef(false);
  const hasUserMovedMapBeforeInitialGpsRef = useRef(false);
  const lastFocusedLockerIdRef = useRef<number | null>(null);
  const shouldIgnoreNextMapPressRef = useRef(false);
  const mapPressSuppressionTimerRef = useRef<number | undefined>(undefined);

  // 방향 트래킹 pending 처리용 refs
  // GPS 첫 위치 수신 후 자동으로 방향 트래킹을 시작해야 할 때 사용
  const locationIntent = useLocationIntent();
  const requestOrientationPermissionRef = useRef<() => Promise<boolean>>(
    async () => false,
  );
  const startOrientationTrackingRef = useRef<() => void>(() => {});
  // handleFirstLocation(deps [])에서 최신값을 읽기 위한 ref
  const isOrientationSupportedRef = useRef<boolean | null>(null);
  const isPendingFocusRef = useRef<boolean>(false);
  const windowHeight = useViewportHeight();
  /**
   * 실제 뷰포트 높이를 재기 전인지.
   *
   * 서버와 하이드레이션 렌더의 windowHeight 는 가정값이라, 그 값으로 컨트롤을
   * 시트만큼 밀어 올리면 위치가 틀린다. 낮은 화면에서는 시트 뒤나 화면 밖에
   * 놓이기까지 한다. 그동안은 밀어 올리지 않고 기본 위치에 둔다.
   *
   * 재는 시점은 useViewportHeight 와 같은 layout effect 라, 실제 높이와 이 플래그가
   * 같은 프레임에 들어온다. 둘이 어긋나면 한쪽만 반영된 중간 상태가 보인다.
   */
  const [hasMeasuredViewport, setHasMeasuredViewport] = useState(false);
  /**
   * 시트 윗변의 라이브 위치. 프레임마다 바뀌므로 state 가 아니라 motion value 다.
   *
   * state 로 두면 지도까지 들고 있는 이 컴포넌트가 드래그 내내 초당 60번 리렌더된다.
   * 시트가 없을 때는 SHEET_OFFSET_NONE_PX 를 넣어 "차지하는 높이 0" 으로 만든다.
   */
  /*
   * 타이머 버튼은 있을 때만 서고 배지 때문에 버튼 지름보다 높다. 스택을 놓을
   * 자리가 있는지 판단하는 쪽이 이 높이를 알아야 낮은 화면에서 검색 바를 덮지
   * 않는다.
   */
  const isLockerTimerControlVisible = useHasActiveLockerTimer();
  const mapControlExtraStackHeight = isLockerTimerControlVisible
    ? LOCKER_TIMER_MAP_CONTROL_HEIGHT_PX
    : 0;
  const safeAreaInsetTop = useSafeAreaInsetTop();
  /*
   * 데스크톱이면 왼쪽 카드가 지도를 가리고, 가운데 시트는 오른쪽 아래 지도 컨트롤과
   * 가로로 겹치지 않는다. 카메라는 레이아웃이 이미 이 폭을 피하게 해 두었고, 여기서는
   * 카메라를 거치지 않는 직접 호출과 컨트롤 위치에만 쓴다.
   */
  const isDesktopLayout = useIsDesktopLayout();
  const openDesktopSettings = useOpenDesktopSettings();
  /*
   * 목록 위에서 연 상세면 목록 옆에 상세 카드가 붙어 두 카드 폭이 가려진다. 레이아웃의
   * 공통 카메라와 같은 판단(주소)을 써서, 카메라를 거치지 않는 직접 호출(클러스터 확대
   * 등)도 같은 폭을 피한다.
   */
  const mapObscuredLeftPx = resolveMapObscuredLeftPx(
    isDesktopLayout,
    isDetailOverListScreen(mapScreenParams),
  );
  /** 데스크톱 컨트롤은 시트를 따라 오르지 않고 기본 자리에 머문다. */
  const mapControlBaseBottom = useMotionValue(MAP_CONTROL_FALLBACK_BOTTOM_PX);
  const mapControlTopReserved = resolveMapControlTopReservedPx(
    mapControlExtraStackHeight,
    safeAreaInsetTop,
  );

  const sheetLiveOffset = useMotionValue(SHEET_OFFSET_NONE_PX);
  /**
   * 시트가 마운트 슬라이드로 올라오는 동안의 진행도. 0 이면 아직 화면 밖이다.
   *
   * 라이브 오프셋만 보면 시트가 열리는 첫 프레임부터 최종 스냅 값이 들어와,
   * 컨트롤이 최종 높이로 먼저 뛰어오른 뒤 시트가 뒤따라 올라온다. 그동안
   * 버튼이 허공에 떠 보인다. 시트가 실제로 차지한 높이에 이 비율을 곱한다.
   */
  const sheetMountProgress = useMotionValue(1);
  /**
   * 시트가 목표 스냅에 닿았는지. 프레임마다 바뀌는 값이 아니라 제스처당 두 번만
   * 뒤집히므로 state 로 둔다.
   */
  const [isSheetSettled, setIsSheetSettled] = useState(true);
  /**
   * 지금 화면에 떠 있는 시트 인스턴스의 식별자.
   *
   * 시트 콜백은 렌더 밖에서 도착하므로 클로저에 갇힌 값 대신 이 ref 를 본다.
   * 값은 아래에서 시트가 정해진 직후 렌더 중에 갱신한다.
   */
  const visibleSheetTokenRef = useRef<string | null>(null);
  /**
   * 밀어 올린 컨트롤의 위치. 시트가 자기 높이를 잡는 방식과 같은 100dvh 기준이라
   * 모바일에서 URL 바가 접혀도 시트 윗변에 붙는다. 상·하한은 CSS 가 매 프레임
   * 계산하므로 React 렌더가 필요 없다.
   */
  const mapControlRaisedBottom = useMotionTemplate`clamp(${MAP_CONTROL_FALLBACK_BOTTOM_PX}px, calc((100dvh - ${sheetLiveOffset}px) * ${sheetMountProgress} + ${MAP_CONTROL_SHEET_GAP_PX}px), calc(100dvh - ${mapControlTopReserved}px))`;
  /**
   * 시트가 보고한 프레임을 컨트롤 위치에 반영한다.
   *
   * 어느 시트 인스턴스가 보낸 프레임인지 함께 받는다. 목록과 상세는 같은 처리를
   * 쓰는데, 시트가 바뀌는 동안에는 나가는 시트의 마지막 프레임이 새 시트가 자리를
   * 잡은 뒤에 도착할 수 있다. 그 값이 반영되면 컨트롤이 엉뚱한 높이로 튄다.
   *
   * 종류만 대조해서는 부족하다. 다른 보관함을 열거나 목록이 바뀌면 시트는 새로
   * 마운트되지만 종류는 그대로다. 화면에 시트가 없을 때(null) 도착한 프레임도
   * 같은 이유로 버린다.
   */
  const applySheetLiveOffset = useCallback(
    (
      token: string,
      { offsetPx, mountProgress, isSettled }: LockerDetailSheetLiveOffsetState,
    ) => {
      if (visibleSheetTokenRef.current !== token) {
        return;
      }

      sheetLiveOffset.set(offsetPx);
      sheetMountProgress.set(mountProgress);
      setIsSheetSettled(isSettled);
    },
    [sheetLiveOffset, sheetMountProgress],
  );

  const pendingLockerDetailOpenTimerRef = useRef<number | undefined>(undefined);
  /** 상세 열기 작업의 세대. 무효화할 때마다 올라간다(`clearPendingLockerDetailOpen`). */
  const lockerDetailOpenGenerationRef = useRef(0);
  /** 지도 타이머 컨트롤로 연 보관함. 시트가 타이머 모달까지 열면 비운다. */
  const [timerAutoOpenLockerId, setTimerAutoOpenLockerId] = useState<
    number | null
  >(null);
  const hasRequestedHomeLocation = useHasRequestedHomeLocationInSession();
  const didRequestHomeLocationRef = useRef(false);
  const didLogHomeLocationSessionSkipRef = useRef(false);

  // 리프레시 버튼 타이머 클린업 레퍼런스
  const refreshTimersRef = useRef<{
    spinning?: number;
    interval?: number;
  }>({});

  const { searchFilters, applySearchFilters, resetSearchFilters } =
    useSearchFilters();
  const {
    sheetMode,
    setSheetMode,
    selectedLockerDetail,
    setSelectedLockerDetail,
    selectedMapPin,
    setSelectedMapPin,
    selectedMapPinOffset,
    setSelectedMapPinOffset,
  } = useMapSheetSession({
    screen: mapScreen,
    deepLinkDetail: loaderData?.detail,
  });
  const {
    snapStage: listSheetSnapStage,
    setSnapStage: setListSheetSnapStage,
    visibleHeightPx: listSheetVisibleHeight,
    setVisibleHeightPx: setListSheetVisibleHeight,
    snapRequest: listSheetSnapRequest,
    requestSnap: requestListSheetSnap,
    clearSnapRequest: clearListSheetSnapRequest,
    handleSnapStageChange: handleListSheetSnapStageChange,
  } = useSheetStageSession<SearchListSheetSnapStage>({
    initialStage: "half",
    initialVisibleHeightPx: resolveSearchListStageVisibleHeight(
      "half",
      VIEWPORT_HEIGHT_FALLBACK_PX,
    ),
  });
  /*
   * 데스크톱에서 상세 카드를 목록 옆에 붙일지. 목록 위에서 연 상세면 목록을 그대로
   * 두고 옆에 붙이고, 아래 깔린 목록이 없으면 검색 카드 아래에 이어 붙인다.
   */
  const isListUnderDetail = hasListUnderDetail({
    sheetMode,
    searchDetailBack,
    mapDetailBack,
  });
  /**
   * 상세 보관함을 비출 때 지도에서 비울 자리.
   *
   * 상세를 여는 콜백들이 의존성을 늘리지 않도록 렌더마다 갱신하는 거울로 둔다.
   * 목록에서 상세를 여는 순간에도 목록이 깔려 있다고 답하므로, 상세 카드가 뜨기
   * 전에 카메라가 미리 두 카드를 피한다.
   */
  const detailFocusInsetsRef = useRef(
    resolveDetailFocusInsets({
      isDesktopLayout,
      isDetailBesideList: isListUnderDetail,
    }),
  );
  detailFocusInsetsRef.current = resolveDetailFocusInsets({
    isDesktopLayout,
    isDetailBesideList: isListUnderDetail,
  });
  const getDetailFocusInsets = useCallback(
    () => detailFocusInsetsRef.current,
    [],
  );
  const {
    snapStage: detailSheetSnapStage,
    setSnapStage: setDetailSheetSnapStage,
    visibleHeightPx: detailSheetVisibleHeight,
    setVisibleHeightPx: setDetailSheetVisibleHeight,
    snapRequest: detailSheetSnapRequest,
    requestSnap: requestDetailSheetSnap,
    clearSnapRequest: clearDetailSheetSnapRequest,
    handleSnapStageChange: handleDetailSheetSnapStageChange,
  } = useSheetStageSession<LockerDetailSheetSnapStage>({
    initialStage: "half",
    initialVisibleHeightPx: resolveDetailSheetVisibleHeight("half"),
  });
  const [searchDraft, setSearchDraft] = useState(
    () => searchQueryFromUrl ?? "",
  );
  const {
    entries: searchHistoryEntries,
    record: recordSearchHistory,
    remove: removeSearchHistory,
    clear: clearSearchHistory,
  } = useSearchHistory();
  const [isNavigationPopupOpen, setIsNavigationPopupOpen] = useState(false);
  const [desktopPinCard, setDesktopPinCard] =
    useState<DesktopPinCardState | null>(null);
  /**
   * 검색 칸을 남겨 둔 채 핀 카드를 띄웠는지.
   *
   * 검색 중 핀을 누르면 검색 화면만 닫고 칸은 그대로 둔다. 카드에서 이어 가는 이동
   * (자세히 보기·길찾기)이 시트 칸을 보고 스스로 정리해야, 앞으로 가기에 떠난 화면과
   * 검색이 남지 않는다. 이동 없이 카드만 닫으면 그때 칸을 되감는다.
   */
  const pinCardKeepsSearchEntryRef = useRef(false);
  /**
   * 핀 카드에서 연 길찾기 팝업이 가리킬 보관함. 상세에서 열면 비워 두고, 팝업은 지금
   * 보이는 상세를 쓴다.
   */
  const [navigationPopupLocker, setNavigationPopupLocker] =
    useState<LockerDetailItem | null>(null);
  /** 기록 칸이 바뀐 순간 이펙트가 읽는 최신 값. */
  const navigationPopupLockerRef = useRef<LockerDetailItem | null>(null);
  navigationPopupLockerRef.current = navigationPopupLocker;

  // 위치 및 방향 트래킹 — 위치 관련 훅과 콜백은 side effect보다 먼저 선언한다.
  const [isCameraCentered, setIsCameraCentered] = useState(false);
  const [isLocationErrorPopupOpen, setIsLocationErrorPopupOpen] =
    useState(false);
  // isLocating 은 GPS 수신 중에만 true 라, 방향 권한 프롬프트를 기다리는 동안은
  // false 다. 그 틈에 새로고침이 눌리지 않도록 버튼을 누른 즉시 잠근다.
  const [isMyLocationPending, setIsMyLocationPending] = useState(false);
  const [isLocationRequestInterrupted, setIsLocationRequestInterrupted] =
    useState(false);
  const [
    isLocationRecoveryNoticeDismissed,
    setIsLocationRecoveryNoticeDismissed,
  ] = useState(false);

  // onFirstLocation을 useCallback으로 메모이즈
  // → 매 렌더마다 새 함수 레퍼런스가 생성되면 useLocationTracking 내부
  //   useEffect([isTracking, onFirstLocation])이 불필요하게 재실행되어 watchPosition이
  //   재등록되는 무한 루프가 발생함
  // setIsCameraCentered는 useState dispatch로 stable하므로 deps [] 안전
  // requestOrientationPermissionRef / startOrientationTrackingRef는
  // render마다 갱신되는 ref이므로 deps []가 안전하다.
  const handleFirstLocation = useCallback(
    (firstLocation: LocationData) => {
      // 버튼 클릭 시 GPS가 꺼진 상태였다면 첫 위치 수신 후 방향 트래킹을 시작한다.
      // requestOrientationPermissionRef / startOrientationTrackingRef는 안정적인 ref로
      // 항상 최신 함수를 참조하므로 deps []가 안전하다.
      if (locationIntent.consumeOrientationStart()) {
        setIsCameraCentered(true);
        // 권한은 handleMyLocation(사용자 제스처 컨텍스트)에서 이미 획득됨
        startOrientationTrackingRef.current();
        return;
      }

      // 지도가 아직 없으면 요청을 남겨 둔다. 꺼내 쓰면 사라져, 지도가 준비된 뒤에도
      // 비추지 못한 채 요청만 없어진다.
      if (mapInstanceRef.current && locationIntent.consumeCenterOnce()) {
        mapCamera.focusOn(firstLocation);
      }
    },
    [locationIntent, mapCamera],
  );

  const handleLocationRequestSettled = useCallback(
    (outcome: LocationRequestOutcome) => {
      const settlement = resolveLocationRequestSettlement({
        outcome,
        isUserInitiated: locationIntent.isUserInitiated(),
      });

      if (outcome === "success") {
        locationIntent.clearUserInitiated();
      }

      if (outcome === "interrupted") {
        setIsLocationRequestInterrupted(true);
        setIsLocationRecoveryNoticeDismissed(false);
      }

      if (settlement.isPendingIntentClearRequired) {
        locationIntent.clear();
      }

      if (settlement.isCameraCenterResetRequired) {
        setIsCameraCentered(false);
      }

      if (settlement.isErrorPopupRequired) {
        setIsLocationErrorPopupOpen(true);
      }

      if (outcome === "permission-denied" || outcome === "unsupported") {
        markHomeLocationRequestedInSession();
        return;
      }

      if (outcome === "cancelled") return;

      clearHomeLocationRequestedInSession();
    },
    [
      locationIntent.clear,
      locationIntent.clearUserInitiated,
      locationIntent.isUserInitiated,
    ],
  );

  // isCameraCentered는 handleFirstLocation 위에서 선언됨
  isCameraCenteredRef.current = isCameraCentered;

  /*
   * 위치는 `_map` 레이아웃이 쥔다(#215 의 1-3). 지도의 초기 카메라가 권한과 GPS 를
   * 보므로 지도보다 먼저 올라갔다. 이 화면은 읽고, 켜 달라고 부탁하고, 알림을 들을 뿐이다.
   */
  const {
    permission,
    isTracking,
    isLocating,
    location,
    error,
    requestStatus: locationRequestStatus,
    startTracking,
    subscribeFirstLocation,
    subscribeRequestSettled,
    isOrientationTracking,
    isOrientationSupported,
    requestOrientationPermission,
    startOrientationTracking,
    stopOrientationTracking,
  } = useMapLocation();

  const handleFirstLocationRef = useRef(handleFirstLocation);
  handleFirstLocationRef.current = handleFirstLocation;
  const handleLocationRequestSettledRef = useRef(handleLocationRequestSettled);
  handleLocationRequestSettledRef.current = handleLocationRequestSettled;

  // 위치 추적이 내는 알림을 듣는다. 위치 추적에게 이 핸들러들을 직접 건네지 않는
  // 이유는 useLocationEventBus 주석에 적었다. 이제 위치 추적은 레이아웃에 있어,
  // 건넬 길 자체가 없다.
  //
  // 이 구독은 startTracking 을 부르는 어떤 이펙트보다 위에 있어야 한다. 지오로케이션이
  // 없는 기기에서 startTracking 은 그 자리에서 "unsupported" 를 알리기 때문이다.
  useEffect(
    () =>
      subscribeFirstLocation((firstLocation) =>
        handleFirstLocationRef.current(firstLocation),
      ),
    [subscribeFirstLocation],
  );
  useEffect(
    () =>
      subscribeRequestSettled((outcome) =>
        handleLocationRequestSettledRef.current(outcome),
      ),
    [subscribeRequestSettled],
  );

  const shouldPreferHomeLocation =
    lockerIdFromQuery === undefined && focusLat == null && focusLng == null;
  /*
   * 주소를 다듬는다. 검증을 통과하지 못한 검색어가 들어오면 검증된 값으로 바꾸고,
   * 필터가 주소에 실리던 시절의 파라미터는 걷어 낸다. 화면은 그대로라 칸을 바꾼다.
   */
  /*
   * 라우터가 보는 위치로 판단한다. `window.location` 을 읽으면 이동이 끝나기 전에는
   * 브라우저 주소가 아직 떠나는 화면이라, 라우터 위치와 비교해 "어긋났다" 고 보고
   * 계속 다시 이동시키는 루프에 빠졌다.
   */
  const searchQueryToNormalize = useRouterState({
    select: (state) => {
      const raw = (state.location.search as Record<string, unknown>).q;
      if (typeof raw !== "string") return null;
      const validated = readSearchQueryParam(raw);
      return validated === raw ? null : (validated ?? "");
    },
  });
  const hasLegacyFilterParams = useRouterState({
    select: (state) => {
      const search = state.location.search as Record<string, unknown>;
      return (
        "filterSizes" in search ||
        "filterIndoorOutdoor" in search ||
        "filterPlaceTypes" in search
      );
    },
  });
  useEffect(() => {
    if (searchQueryToNormalize === null && !hasLegacyFilterParams) return;

    mapScreenNavigation.replaceSearch((prev) => {
      const next =
        searchQueryToNormalize === null
          ? { ...prev }
          : withSearchQueryParam(prev, searchQueryToNormalize);
      delete next.filterSizes;
      delete next.filterIndoorOutdoor;
      delete next.filterPlaceTypes;
      return next;
    });
  }, [
    hasLegacyFilterParams,
    mapScreenNavigation.replaceSearch,
    searchQueryToNormalize,
  ]);

  /*
   * 검색창에 남은 글자를 주소의 검색어에 맞춘다. 뒤로가기로 다른 검색 결과에 돌아오면
   * 검색창도 그 검색어를 보여야 한다.
   */
  useEffect(() => {
    const nextSearchQuery = searchQueryFromUrl ?? "";

    setSearchDraft((previousDraft) =>
      previousDraft === nextSearchQuery ? previousDraft : nextSearchQuery,
    );
  }, [searchQueryFromUrl]);

  useEffect(() => {
    if (activeLockerId === null) {
      lastFocusedLockerIdRef.current = null;
      isPendingFocusRef.current = false;
    }
  }, [activeLockerId]);

  useIsomorphicLayoutEffect(() => {
    setHasMeasuredViewport(true);
  }, []);

  useEffect(() => {
    const hasRequestedHomeLocationInCurrentSession =
      hasRequestedHomeLocationInSession();
    const canStartAutoLocationRequest =
      shouldPreferHomeLocation &&
      location == null &&
      permission !== "denied" &&
      !isTracking &&
      !isLocating &&
      error == null &&
      !hasRequestedHomeLocation &&
      !didRequestHomeLocationRef.current &&
      !hasRequestedHomeLocationInCurrentSession &&
      !isLocationRequestInterrupted;
    const shouldLogHomeLocationSessionSkip =
      shouldPreferHomeLocation &&
      location == null &&
      permission === "prompt" &&
      (hasRequestedHomeLocation || hasRequestedHomeLocationInCurrentSession) &&
      !isLocating &&
      !isTracking &&
      !didLogHomeLocationSessionSkipRef.current;

    if (!canStartAutoLocationRequest) {
      if (shouldLogHomeLocationSessionSkip) {
        didLogHomeLocationSessionSkipRef.current = true;
        postLocationDiagnostic("home_auto_request_skipped_session", {
          hasSessionRequestMarker: true,
          isLocating,
          isTracking,
          permission,
        });
      }
      return;
    }

    didRequestHomeLocationRef.current = true;
    postLocationDiagnostic("home_auto_request_started", {
      hasSessionRequestMarker: false,
      isLocating: true,
      isTracking: true,
      permission,
    });
    markHomeLocationRequestedInSession();
    startTracking();
  }, [
    error,
    hasRequestedHomeLocation,
    isLocating,
    isTracking,
    isLocationRequestInterrupted,
    location,
    permission,
    shouldPreferHomeLocation,
    startTracking,
  ]);

  useEffect(() => {
    if (
      didApplyInitialGpsCenterRef.current ||
      hasUserMovedMapBeforeInitialGpsRef.current ||
      permission !== "granted" ||
      !location ||
      !mapInstance ||
      lockerIdFromQuery !== undefined ||
      focusLat != null ||
      focusLng != null ||
      context !== "idle" ||
      sheetMode !== "idle"
    ) {
      return;
    }

    if (
      Math.abs(mapBootstrap.center.lat - location.lat) > 0.000001 ||
      Math.abs(mapBootstrap.center.lng - location.lng) > 0.000001
    ) {
      return;
    }

    didApplyInitialGpsCenterRef.current = true;
    mapCamera.focusOn(location, { zoom: mapBootstrap.zoom });
  }, [
    context,
    focusLat,
    focusLng,
    lockerIdFromQuery,
    location,
    mapBootstrap,
    mapInstance,
    permission,
    sheetMode,
    mapCamera.focusOn,
  ]);

  // 방향 트래킹 함수/값을 ref로 최신 참조 유지 (handleFirstLocation deps [] 유지 목적)
  requestOrientationPermissionRef.current = requestOrientationPermission;
  startOrientationTrackingRef.current = startOrientationTracking;
  isOrientationSupportedRef.current = isOrientationSupported;
  const {
    isOpen: isLocationPopupOpen,
    openPopup: openLocationPopup,
    closePopup: closeLocationPopup,
  } = useLocationPermissionPopup();

  const [isOrientationDeniedPopupOpen, setIsOrientationDeniedPopupOpen] =
    useState(false);

  /*
   * 첫 방문 안내는 아무것도 열려 있지 않은 홈에서만 띄운다. 시트나 검색 위에
   * 뜨면 그 화면의 하단을 가리고, 권한 팝업보다 층이 높아 딤 위로 올라온다.
   * 첫 방문은 권한을 묻는 때이기도 해서 팝업이 다 닫힌 뒤로 미룬다. 위치 복구
   * 안내와는 같은 자리를 다투므로 그쪽이 먼저다. 지도가 뜬 뒤에만 띄운다. 오류
   * 안내 위에 겹치거나, 다시 시도하는 동안 잠깐 떴다 사라지지 않게 한다.
   */
  const canShowWelcomeSnackbar =
    !isMapLoading &&
    !hasMapError &&
    context === "idle" &&
    sheetMode === "idle" &&
    !isSearchOpen &&
    // 데스크톱 설정 모달의 딤 위로 올라오지 않게 한다.
    search.settings === undefined &&
    !isLocationPopupOpen &&
    !isLocationErrorPopupOpen &&
    !isOrientationDeniedPopupOpen &&
    (!isLocationRequestInterrupted || isLocationRecoveryNoticeDismissed);
  const {
    isVisible: isWelcomeSnackbarVisible,
    dismiss: dismissWelcomeSnackbar,
  } = useWelcomeSnackbar(canShowWelcomeSnackbar);

  // 위치 권한 거부 시 카메라 추적을 해제하고 설정 안내를 연다.
  useEffect(() => {
    if (permission === "denied") {
      setIsCameraCentered(false);

      if (
        locationRequestStatus === "permission-denied" ||
        locationRequestStatus === "unsupported"
      ) {
        openLocationPopup();
      }
    }
  }, [locationRequestStatus, permission, openLocationPopup]);

  // 리프레시 버튼 관련 상태
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCooldownRemaining, setRefreshCooldownRemaining] = useState(0);
  const [isRefreshSpinning, setIsRefreshSpinning] = useState(false);

  const handleRefreshMap = useCallback(() => {
    if (!mapInstanceRef.current || isRefreshing) return;

    setIsRefreshing(true);
    setRefreshCooldownRemaining(5);
    setIsRefreshSpinning(true);

    refreshTimersRef.current.spinning = window.setTimeout(
      () => setIsRefreshSpinning(false),
      500,
    );

    remountMap();
    void queryClient.invalidateQueries({
      queryKey: [LOCKER_PINS_QUERY_KEY],
      refetchType: "active",
    });

    refreshTimersRef.current.interval = window.setInterval(() => {
      setRefreshCooldownRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(refreshTimersRef.current.interval);
          setIsRefreshing(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    // 보던 자리를 저장하는 것은 remountMap 이 함께 한다. 카메라를 지키는 일은
    // 지도를 쥔 쪽의 몫이다.
  }, [isRefreshing, queryClient, remountMap]);

  /**
   * 진행 중인 상세 열기를 무효화한다.
   *
   * 예약된 타이머를 지우는 것만으로는 모자라다. 상세 열기는 즐겨찾기 변경을 서버에
   * 보내는 동안 기다리는데, 이미 그 기다림에 들어간 작업은 타이머가 아니라서 지울
   * 수 없다. 그래서 세대 번호를 올린다. 작업은 기다림이 끝난 뒤와 타이머 안에서 자기
   * 번호가 아직 최신인지 보고, 아니면 아무것도 바꾸지 않는다.
   */
  const clearPendingLockerDetailOpen = useCallback(() => {
    window.clearTimeout(pendingLockerDetailOpenTimerRef.current);
    pendingLockerDetailOpenTimerRef.current = undefined;
    lockerDetailOpenGenerationRef.current += 1;
  }, []);

  // 언마운트 시 리프레시 타이머 클린업
  useEffect(() => {
    return () => {
      window.clearTimeout(refreshTimersRef.current.spinning);
      window.clearInterval(refreshTimersRef.current.interval);
      window.clearTimeout(pendingLockerDetailOpenTimerRef.current);
    };
  }, []);

  const handleMyLocation = useCallback(async () => {
    setIsMyLocationPending(true);
    try {
      setIsLocationErrorPopupOpen(false);

      if (isLocationRequestInterrupted) {
        reloadForLocationRecovery();
        return;
      }

      locationIntent.clear();

      if (permission === "denied") {
        locationIntent.requestCenterOnce();
        startTracking();
        return;
      }

      // 홈 화면 idle 컨텍스트 여부 판단
      // 검색 중이거나 핀/시트가 활성화된 상황에서는 단순 위치 이동만 수행한다.
      const isHomeContext =
        context === "idle" && sheetMode === "idle" && !isSearchOpen;

      if (!isHomeContext) {
        // 비홈 컨텍스트: isCameraCentered 변경 없이 단순 위치 이동만 수행
        if (location && mapInstanceRef.current) {
          mapCamera.focusOn(location);
        } else if (!isTracking) {
          // GPS가 꺼진 경우: 켜고 첫 위치 수신 후 이동 (단순 이동, 상태 변경 없음)
          locationIntent.requestCenterOnce();
          startTracking();
        }
        return;
      }

      // ── 홈 idle 컨텍스트 전용 로직 ──────────────────────────────

      // 방향 센서가 확정적으로 없는 환경(데스크톱 등): 단순 panTo만 제공
      // isCameraCentered를 세팅하지 않아 카메라 추적 상태로 진입하지 않는다.
      if (isOrientationSupported === false) {
        if (location && mapInstanceRef.current) {
          mapCamera.focusOn(location);
        } else if (!isTracking) {
          locationIntent.requestCenterOnce();
          startTracking();
        }
        return;
      }

      // 상태 2(방향 트래킹 활성) → 상태 0으로 복귀
      if (isOrientationTracking) {
        setIsCameraCentered(false);
        stopOrientationTracking();
        return;
      }

      // isOrientationSupported === false 케이스는 위 guard에서 early return 처리됨
      // 이 시점에서 isOrientationSupported는 true(지원) 또는 null(미확정, 시도)이므로
      // 방향 트래킹을 항상 시도한다.

      if (!isTracking) {
        // GPS가 꺼진 경우: 켜고 첫 위치 수신 후 방향 트래킹 시작
        // iOS 13+는 DeviceOrientationEvent.requestPermission이 사용자 제스처 컨텍스트에서만
        // 동작하므로 GPS 콜백(handleFirstLocation) 시점이 아닌 지금 요청해야 한다.
        const granted = await requestOrientationPermission();
        if (!granted) {
          setIsOrientationDeniedPopupOpen(true);
          return;
        }
        locationIntent.requestOrientationStart();
        startTracking();
        // 권한은 이미 위에서 획득 — handleFirstLocation에서 startOrientationTracking 직접 호출
      } else {
        if (!location) {
          const granted = await requestOrientationPermission();
          if (!granted) {
            setIsOrientationDeniedPopupOpen(true);
            return;
          }
          locationIntent.requestOrientationStart();
          return;
        }

        // GPS 이미 켜진 경우: 즉시 방향 트래킹 시작 (지원 환경)
        // → 중간 단계(카메라 고정만) 없이 바로 방향 트래킹까지 진입
        if (location && mapInstanceRef.current) {
          mapCamera.focusOn(location);
        }
        setIsCameraCentered(true);
        const granted = await requestOrientationPermission();
        if (granted) {
          startOrientationTracking();
        } else {
          setIsOrientationDeniedPopupOpen(true);
        }
      }
    } finally {
      setIsMyLocationPending(false);
    }
  }, [
    permission,
    isLocationRequestInterrupted,
    context,
    sheetMode,
    isSearchOpen,
    location,
    isTracking,
    isOrientationTracking,
    isOrientationSupported,
    startTracking,
    requestOrientationPermission,
    startOrientationTracking,
    stopOrientationTracking,
    mapCamera.focusOn,
    locationIntent.clear,
    locationIntent.requestCenterOnce,
    locationIntent.requestOrientationStart,
  ]);

  const handleDismissLocationRecoveryNotice = useCallback(() => {
    setIsLocationRecoveryNoticeDismissed(true);
  }, []);

  const handleWelcomeSnackbarAction = useCallback(() => {
    dismissWelcomeSnackbar();
    if (isDesktopLayout) {
      openDesktopSettings("service-guide");
      return;
    }
    void navigate({ to: "/settings/service-guide" });
  }, [dismissWelcomeSnackbar, isDesktopLayout, navigate, openDesktopSettings]);

  // 상세를 닫으면 파라미터가 사라진다. 그때 표시를 지워야 같은 보관함을 다시
  // 열었을 때 카메라를 다시 맞춘다.
  useEffect(() => {
    if (lockerIdFromQuery === undefined) {
      focusedDeepLinkLockerIdRef.current = undefined;
    }
  }, [lockerIdFromQuery]);

  /**
   * 그려진 시트에 딸린 표현 상태를 비운다. 주소는 건드리지 않는다.
   *
   * 화면을 떠나는 길은 둘이다. 앱 안 버튼은 주소를 바꾸고 이 함수로 표현을 비운다.
   * 기기 뒤로가기는 주소가 먼저 바뀌고, 화면이 그것을 따라가며 이 함수를 부른다.
   */
  const clearMapPresentation = useCallback(() => {
    clearPendingLockerDetailOpen();
    // 맥락이 바뀌면 카메라 고정을 푼다. 남아 있으면 GPS 갱신이 지도를 끌고 간다.
    setIsCameraCentered(false);
    setSelectedLockerDetail(null);
    setSelectedMapPin(null);
    setSelectedMapPinOffset(null);
    pinSelectedInAppRef.current = false;
    setIsNavigationPopupOpen(false);
  }, [
    clearPendingLockerDetailOpen,
    setSelectedLockerDetail,
    setSelectedMapPin,
    setSelectedMapPinOffset,
  ]);

  /** 지도에서 연 장소 목록·상세를 닫고 홈으로 나간다. */
  const resetMapContext = useCallback(() => {
    clearMapPresentation();
    void flushLockerSheetMutations();
    resetSearchFilters();
    setSheetMode("idle");
    mapScreenNavigation.exitToHome();
  }, [
    clearMapPresentation,
    flushLockerSheetMutations,
    mapScreenNavigation.exitToHome,
    setSheetMode,
    resetSearchFilters,
  ]);

  /** 검색을 끝내고 홈으로 나간다. 검색이 쌓은 칸을 모두 되감는다. */
  const resetSearchContext = useCallback(() => {
    clearMapPresentation();
    void flushLockerSheetMutations();
    setSearchDraft("");
    resetSearchFilters();
    setSheetMode("idle");
    setIsSearchOpen(false);
    mapScreenNavigation.exitToHome();
  }, [
    clearMapPresentation,
    flushLockerSheetMutations,
    mapScreenNavigation.exitToHome,
    setIsSearchOpen,
    setSheetMode,
    resetSearchFilters,
  ]);

  const handleOpenSearch = useCallback(() => {
    // 남겨 둔 검색 칸이 있으면 그 칸으로 다시 연다(`pushSheetEntry` 가 같은 칸은 건너뛴다).
    pinCardKeepsSearchEntryRef.current = false;
    clearPendingLockerDetailOpen();

    if (context === "map") {
      resetMapContext();
    }

    /*
     * 시트는 겹쳐 열지 않는다. 필터가 열려 있으면 닫고 오버레이를 연다. 히스토리의
     * 필터 칸은 오버레이 칸을 만들 때 함께 되감는다(`pushSheetEntry`).
     */
    if (sheetMode === "filter") {
      setSheetMode("list");
    }

    // 검색 오버레이 진입 시 카메라 고정 해제:
    // isSearchOpen이 false로 바뀔 때 카메라 추적 effect가 재발동해
    // 지도가 강제로 현재 위치로 이동하는 버그를 방지한다.
    setIsCameraCentered(false);
    setIsSearchOpen(true);
    /*
     * 오버레이도 히스토리 칸을 하나 만들어 기기 뒤로가기로 닫힌다. 지도 맥락을 닫느라
     * 히스토리를 되감는 중이면, 칸은 되감기가 끝난 뒤에 만든다.
     */
    mapScreenNavigation.pushSheetEntry("searchOverlay");
  }, [
    clearPendingLockerDetailOpen,
    context,
    mapScreenNavigation.pushSheetEntry,
    resetMapContext,
    setIsSearchOpen,
    setSheetMode,
    sheetMode,
  ]);

  /*
   * 확정하지 않은 초안은 남기지 않는다. 기기 뒤로가기로 닫을 때와 같게 맞춘다.
   * 초안을 남기면 되감을 곳이 없을 때 검색 결과를 다시 여는 길이 한 번도 검색하지
   * 않은 글자로 결과를 연다. 이미 검색한 값은 주소의 q 로 돌아온다.
   */
  const handleCloseSearch = useCallback(() => {
    setIsSearchOpen(false);
    mapScreenNavigation.closeSheetEntry("searchOverlay");
  }, [mapScreenNavigation.closeSheetEntry, setIsSearchOpen]);

  const handleExitSearchContext = resetSearchContext;

  const searchCoordinates = useMemo(() => {
    const round4 = (n: number) => Math.round(n * 10000) / 10000;

    if (location) {
      return { lat: round4(location.lat), lng: round4(location.lng) };
    }

    if (mapInstance) {
      const center = mapInstance.getCenter();
      return { lat: round4(center.lat()), lng: round4(center.lng()) };
    }

    return DEFAULT_SEARCH_COORDINATES;
  }, [location, mapInstance]);

  const activePlaceId = useMemo(
    () =>
      resolveActivePlaceId({
        context,
        listKind,
        searchPlaceId,
        mapPlaceId,
      }),
    [context, listKind, mapPlaceId, searchPlaceId],
  );

  const shouldFetchKeywordList = shouldFetchKeywordSearch({
    context,
    listKind,
    sheetMode,
    searchDetailBack,
    searchQuery: effectiveSearchQuery,
  });

  const shouldFetchPlaceList = shouldFetchPlaceLockers({
    context,
    listKind,
    sheetMode,
    searchDetailBack,
    mapDetailBack,
    activePlaceId,
  });

  const keywordSearchParams = useMemo(() => {
    if (!shouldFetchKeywordList) {
      return null;
    }

    const keyword = getValidatedSearchQuery(effectiveSearchQuery);
    if (!keyword) {
      return null;
    }

    return {
      keyword,
      lat: searchCoordinates.lat,
      lng: searchCoordinates.lng,
      ...toLockerSearchFilterParams(searchFilters),
    };
  }, [
    searchCoordinates.lat,
    searchCoordinates.lng,
    searchFilters,
    effectiveSearchQuery,
    shouldFetchKeywordList,
  ]);

  const placeLockersParams = useMemo(() => {
    if (!shouldFetchPlaceList || activePlaceId == null) {
      return null;
    }

    return {
      placeId: activePlaceId,
      lat: searchCoordinates.lat,
      lng: searchCoordinates.lng,
      ...toPlaceLockersFilterParams(searchFilters),
    };
  }, [
    activePlaceId,
    searchCoordinates.lat,
    searchCoordinates.lng,
    searchFilters,
    shouldFetchPlaceList,
  ]);

  const {
    data: keywordSearchResults,
    isPending: isKeywordSearchPending,
    isError: isKeywordSearchError,
    refetch: refetchKeywordSearch,
  } = useLockerSearch(keywordSearchParams);

  const {
    data: placeLockersResults,
    isPending: isPlaceLockersPending,
    isError: isPlaceLockersError,
    refetch: refetchPlaceLockers,
  } = usePlaceLockers(placeLockersParams);

  const lockerDetailParams = useMemo(() => {
    if (activeLockerId == null) {
      return null;
    }

    const origin = lockerDetailQueryOrigin ?? searchCoordinates;

    return {
      lockerId: activeLockerId,
      lat: origin.lat,
      lng: origin.lng,
    };
  }, [activeLockerId, lockerDetailQueryOrigin, searchCoordinates]);

  const {
    data: lockerDetail,
    isError: isLockerDetailError,
    isPending: isLockerDetailPending,
    isFetching: isLockerDetailFetching,
    refetch: refetchLockerDetail,
  } = useLockerDetail(lockerDetailParams);

  const lockerDetailLoadState = useMemo((): LockerDetailLoadState => {
    if (sheetMode !== "detail" || activeLockerId == null) {
      return "ready";
    }

    if (isLockerDetailError) {
      return "error";
    }

    if ((isLockerDetailPending || isLockerDetailFetching) && !lockerDetail) {
      return "loading";
    }

    return "ready";
  }, [
    activeLockerId,
    isLockerDetailError,
    isLockerDetailFetching,
    isLockerDetailPending,
    lockerDetail,
    sheetMode,
  ]);

  const lastValidPlaceLockersRef = useRef<{
    placeId: number;
    pins: LockerPinItemResponse[];
    placeName: string | null;
  } | null>(null);

  const lastValidSpreadCenterRef = useRef<{
    placeId: number;
    latitude: number;
    longitude: number;
  } | null>(null);

  if (
    placeLockersResults &&
    activePlaceId != null &&
    placeLockersResults.placeId === activePlaceId
  ) {
    lastValidPlaceLockersRef.current = {
      placeId: activePlaceId,
      pins: searchLockerItemsToPins(placeLockersResults.lockers),
      placeName: placeLockersResults.placeName || null,
    };
    lastValidSpreadCenterRef.current = {
      placeId: activePlaceId,
      latitude: placeLockersResults.latitude,
      longitude: placeLockersResults.longitude,
    };
  }

  useEffect(() => {
    if (activePlaceId == null) {
      lastValidPlaceLockersRef.current = null;
      lastValidSpreadCenterRef.current = null;
    } else {
      if (
        lastValidPlaceLockersRef.current &&
        lastValidPlaceLockersRef.current.placeId !== activePlaceId
      ) {
        lastValidPlaceLockersRef.current = null;
      }
      if (
        lastValidSpreadCenterRef.current &&
        lastValidSpreadCenterRef.current.placeId !== activePlaceId
      ) {
        lastValidSpreadCenterRef.current = null;
      }
    }
  }, [activePlaceId]);

  // 아래 세 memo 는 lastValidPlaceLockersRef 를 읽는다. ref 는 변경이
  // 감지되지 않으므로, 그 ref 를 채우는 placeLockersResults 를 트리거로 넣어야
  // 새 결과가 반영된다. 빼면 이전 장소의 핀이 그대로 남는다.
  // biome-ignore lint/correctness/useExhaustiveDependencies: placeLockersResults 는 ref 갱신 트리거다
  const searchResultPins = useMemo(() => {
    const pins =
      context === "search" && listKind === "place"
        ? activePlaceId != null &&
          lastValidPlaceLockersRef.current?.placeId === activePlaceId
          ? lastValidPlaceLockersRef.current.pins
          : []
        : searchResultItemsToPins(keywordSearchResults?.items ?? []);

    return applyFavoriteOverlayToPins(
      pins,
      favoriteSession.getEffectiveIsFavorite,
    );
  }, [
    context,
    keywordSearchResults?.items,
    listKind,
    activePlaceId,
    placeLockersResults,
    favoriteSession.getEffectiveIsFavorite,
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: placeLockersResults 는 ref 갱신 트리거다
  const mapPlacePins = useMemo(() => {
    if (activePlaceId == null) return [];

    const pins =
      lastValidPlaceLockersRef.current?.placeId === activePlaceId
        ? lastValidPlaceLockersRef.current.pins
        : [];

    return applyFavoriteOverlayToPins(
      pins,
      favoriteSession.getEffectiveIsFavorite,
    );
  }, [
    activePlaceId,
    placeLockersResults,
    favoriteSession.getEffectiveIsFavorite,
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: placeLockersResults 는 ref 갱신 트리거다
  const activePlaceName = useMemo(() => {
    if (context === "map" || listKind === "place") {
      return lastValidPlaceLockersRef.current?.placeId === activePlaceId
        ? lastValidPlaceLockersRef.current.placeName
        : null;
    }
    return null;
  }, [context, listKind, activePlaceId, placeLockersResults]);

  const applySearchSelection = useCallback(
    (selection: SearchSelectionState) => {
      setSearchDraft(selection.searchDraft);
    },
    [],
  );

  /**
   * 상세 주소로 간다. 아래 깔린 목록(`q`·`place`)은 그대로 둔다.
   *
   * 목록이나 홈에서 열면 더 깊은 화면이라 칸이 생기고, 상세를 연 채 다른 보관함을
   * 고르면 형제라 칸이 바뀐다(`map-screen`). 이미 그 보관함이면 아무 일도 하지 않는다.
   *
   * 주소는 id 만 쓴다(`toLockerPathSlug`). 이름을 붙이던 때는 상세 응답을 받은 뒤
   * 주소를 한 번 더 고쳐 썼는데, 새로고침 도중 그 고쳐 쓰기가 끼면 브라우저가 칸의
   * 표시를 버렸다. id 만 쓰면 연 뒤에 주소가 바뀔 일이 없다.
   *
   * `base` 는 상세를 붙이기 전에 아래 목록을 바꿔야 할 때 쓴다. 자동완성으로 검색
   * 결과를 건너뛰고 바로 상세를 여는 경우다.
   */
  const syncLockerDetailUrl = useCallback(
    (lockerId: number, base?: SearchUrlUpdate) => {
      mapScreenNavigation.goTo((prev) => {
        const next = base ? base(prev) : prev;
        return !base && parseLockerSearchParam(next.locker) === lockerId
          ? prev
          : withLockerDetailParam(next, String(lockerId));
      });
    },
    [mapScreenNavigation.goTo],
  );

  const openLockerDetailById = useCallback(
    async (
      lockerId: number,
      optimisticDetail?: LockerDetailItem,
      options?: {
        detailSnap?: LockerDetailSnap;
        animateOnMount?: boolean;
        syncUrl?: boolean;
        /** 상세를 붙이기 전에 아래 목록을 바꿀 때. `syncLockerDetailUrl` 의 `base`. */
        urlBase?: SearchUrlUpdate;
      },
    ) => {
      clearPendingLockerDetailOpen();
      handledOpenLockerIdRef.current = lockerId;
      // 앱 안에서 연 상세도 URL 에 locker 가 붙는다. 카메라는 이 경로가 직접
      // 맞추므로 여기서 기록해 두지 않으면, 테마를 바꿔 지도를 다시 만들 때
      // handleMapLoad 가 새 딥링크로 보고 옮겨 둔 카메라를 되돌린다.
      focusedDeepLinkLockerIdRef.current = lockerId;
      setLockerDetailQueryOrigin({
        lat: searchCoordinates.lat,
        lng: searchCoordinates.lng,
      });
      const generation = lockerDetailOpenGenerationRef.current;
      await flushLockerSheetMutations();

      // 기다리는 동안 주소가 상세를 벗어났거나 다른 화면으로 갔으면 열지 않는다.
      if (lockerDetailOpenGenerationRef.current !== generation) {
        return false;
      }

      if (options?.syncUrl !== false) {
        syncLockerDetailUrl(lockerId, options?.urlBase);
      }

      // 상태 변경 및 UI 언마운트를 다음 이벤트 루프로 연기하여 클릭 액션 소실 방지
      pendingLockerDetailOpenTimerRef.current = window.setTimeout(() => {
        pendingLockerDetailOpenTimerRef.current = undefined;
        if (lockerDetailOpenGenerationRef.current !== generation) {
          return;
        }
        setSelectedLockerDetail(
          optimisticDetail ?? createLockerDetailPlaceholder(lockerId),
        );
        setIsNavigationPopupOpen(false);
        setIsSearchOpen(false);
        setLockerDetailOpensFull(options?.detailSnap === "full");
        setLockerDetailAnimatesOnMount(options?.animateOnMount ?? true);
        setSheetMode("detail");

        isPendingFocusRef.current = true;

        if (
          optimisticDetail?.latitude !== undefined &&
          optimisticDetail?.longitude !== undefined
        ) {
          isPendingFocusRef.current = false;

          if (
            lastFocusedLockerIdRef.current !== lockerId &&
            mapInstanceRef.current
          ) {
            lastFocusedLockerIdRef.current = lockerId;
            mapCamera.focusOn(
              {
                lat: optimisticDetail.latitude,
                lng: optimisticDetail.longitude,
              },
              {
                ...getDetailFocusInsets(),
                zoom: DETAIL_FOCUS_ZOOM,
              },
            );
          }
        }
      }, 0);

      return true;
    },
    [
      flushLockerSheetMutations,
      clearPendingLockerDetailOpen,
      setIsSearchOpen,
      searchCoordinates.lat,
      searchCoordinates.lng,
      syncLockerDetailUrl,
      mapCamera.focusOn,
      setSelectedLockerDetail,
      setSheetMode,
      getDetailFocusInsets,
    ],
  );

  /**
   * 지도의 타이머 컨트롤을 눌렀을 때. 해당 보관함 상세를 열고 타이머 모달까지
   * 이어서 띄운다.
   *
   * 요청은 시트가 처리한 뒤 곧바로 지운다. 남겨 두면 나중에 같은 보관함을 마커로
   * 열 때도 모달이 따라 열린다.
   */
  const handleTimerControlSelect = useCallback(
    (lockerId: number) => {
      setTimerAutoOpenLockerId(lockerId);
      // 즐겨찾기에서 들어올 때와 같이 full 로 연다. 목적지를 이미 정하고 누른
      // 진입이라 하프에서 다시 끌어올릴 이유가 없다.
      void openLockerDetailById(lockerId, undefined, { detailSnap: "full" });
    },
    [openLockerDetailById],
  );

  const handleTimerAutoOpenHandled = useCallback(() => {
    setTimerAutoOpenLockerId(null);
  }, []);

  /**
   * 검색에서 장소의 보관함 목록을 연다. 검색 결과보다 한 칸 깊다.
   *
   * 자동완성·검색 기록에서 고르면 검색어를 그 장소 이름으로 바꾼다. 검색창에는 사용자가
   * 친 글자(`draft`)가 남는다.
   */
  const openSearchPlaceList = useCallback(
    (
      placeId: number,
      options: {
        applySelection?: boolean;
        draft?: string;
        placeName?: string;
      } = {},
    ) => {
      clearPendingLockerDetailOpen();

      let nextQuery: string | undefined;
      if (options.applySelection && options.placeName) {
        const selection = createPlaceSearchSelection(
          options.draft ?? searchDraft,
          options.placeName,
        );
        setSearchDraft(selection.searchDraft);
        nextQuery = selection.searchQuery;
      }

      mapScreenNavigation.goTo((prev) => {
        const base = withoutLockerDetailParams(prev);
        return withPlaceParam(
          nextQuery !== undefined
            ? withSearchQueryParam(base, nextQuery)
            : base,
          placeId,
        );
      });

      setSelectedLockerDetail(null);
      setIsNavigationPopupOpen(false);
      setIsSearchOpen(false);
      setSheetMode("list");
    },
    [
      clearPendingLockerDetailOpen,
      mapScreenNavigation.goTo,
      searchDraft,
      setIsSearchOpen,
      setSelectedLockerDetail,
      setSheetMode,
    ],
  );

  /** 지도에서 장소 핀을 눌러 그 장소의 보관함 목록을 연다. 검색 맥락을 벗어난다. */
  const openMapPlaceList = useCallback(
    (placeId: number) => {
      clearPendingLockerDetailOpen();
      // 맨 컨텍스트로 전환 시 카메라 고정 해제
      setIsCameraCentered(false);

      mapScreenNavigation.goTo((prev) =>
        withPlaceParam(
          withoutSearchContextParams(withoutLockerDetailParams(prev)),
          placeId,
        ),
      );

      setSelectedLockerDetail(null);
      setSelectedMapPin(null);
      setSelectedMapPinOffset(null);
      setIsNavigationPopupOpen(false);
      setIsSearchOpen(false);
      setSheetMode("list");
    },
    [
      clearPendingLockerDetailOpen,
      mapScreenNavigation.goTo,
      setIsSearchOpen,
      setSelectedLockerDetail,
      setSelectedMapPin,
      setSelectedMapPinOffset,
      setSheetMode,
    ],
  );

  /** 검색어로 검색 결과를 연다. 홈에서는 칸을 만들고, 검색 중에는 칸을 바꾼다. */
  const handleSelectSearch = useCallback(
    (query: string) => {
      const attempt = resolveSearchQuerySubmitAttempt(query);

      if (!attempt.ok) {
        return;
      }

      clearPendingLockerDetailOpen();
      recordSearchHistory({ kind: "keyword", query: attempt.query });
      applySearchSelection(createKeywordSearchSelection(attempt.query));

      mapScreenNavigation.goTo((prev) =>
        withSearchQueryParam(
          withoutSearchContextParams(withoutLockerDetailParams(prev)),
          attempt.query,
        ),
      );

      setSelectedLockerDetail(null);
      setSelectedMapPin(null);
      setSelectedMapPinOffset(null);
      setIsNavigationPopupOpen(false);
      setIsSearchOpen(false);
      setSheetMode("list");
    },
    [
      applySearchSelection,
      clearPendingLockerDetailOpen,
      mapScreenNavigation.goTo,
      recordSearchHistory,
      setIsSearchOpen,
      setSelectedLockerDetail,
      setSelectedMapPin,
      setSelectedMapPinOffset,
      setSheetMode,
    ],
  );

  /**
   * 자동완성·검색 기록에서 보관함을 골랐을 때. 검색 결과를 건너뛰고 바로 상세를 연다.
   *
   * 상세 아래에는 그 검색어의 결과 목록이 깔린다. 그래서 상세에서 돌아가면 검색
   * 결과가 나온다. 주소 한 번에 검색어와 상세를 함께 쓴다.
   */
  const openLockerFromSearchSelection = useCallback(
    (
      lockerId: number,
      sourceQuery: string,
      optimisticDetail: LockerDetailItem,
    ) => {
      const lockerSearchSelection = createLockerSearchSelection(
        sourceQuery,
        optimisticDetail.title,
      );
      setSearchDraft(lockerSearchSelection.searchDraft);
      void openLockerDetailById(lockerId, optimisticDetail, {
        urlBase: (prev) =>
          withSearchQueryParam(
            withoutSearchContextParams(withoutLockerDetailParams(prev)),
            lockerSearchSelection.searchQuery,
          ),
      });
    },
    [openLockerDetailById],
  );

  const handleSelectSearchAutocomplete = useCallback(
    (item: SearchAutocompleteItemData, sourceQuery: string) => {
      if (item.itemType === "LOCKER") {
        recordSearchHistory({
          kind: "locker",
          lockerId: item.lockerId,
          title: item.title,
          searchDraft: sourceQuery,
        });
        openLockerFromSearchSelection(
          item.lockerId,
          sourceQuery,
          createLockerDetailFromAutocompleteItem(item),
        );
        return;
      }

      recordSearchHistory({
        kind: "place",
        placeId: item.placeId,
        title: item.title,
        searchDraft: sourceQuery,
      });
      openSearchPlaceList(item.placeId, {
        applySelection: true,
        draft: sourceQuery,
        placeName: item.title,
      });
    },
    [openLockerFromSearchSelection, openSearchPlaceList, recordSearchHistory],
  );

  const handleSelectSearchHistory = useCallback(
    (entry: SearchHistoryEntry) => {
      if (entry.kind === "keyword") {
        handleSelectSearch(entry.query);
        return;
      }

      if (entry.kind === "locker") {
        const sourceQuery = resolveSearchHistorySelectionQuery(entry);
        recordSearchHistory({
          kind: "locker",
          lockerId: entry.lockerId,
          title: entry.title,
          searchDraft: sourceQuery,
        });
        openLockerFromSearchSelection(
          entry.lockerId,
          sourceQuery,
          createLockerDetailFromHistoryEntry(entry),
        );
        void queryClient.invalidateQueries({
          queryKey: [LOCKER_DETAIL_QUERY_KEY, entry.lockerId],
        });
        return;
      }

      const sourceQuery = resolveSearchHistorySelectionQuery(entry);
      recordSearchHistory({
        kind: "place",
        placeId: entry.placeId,
        title: entry.title,
        searchDraft: sourceQuery,
      });
      openSearchPlaceList(entry.placeId, {
        applySelection: true,
        draft: sourceQuery,
        placeName: entry.title,
      });
    },
    [
      handleSelectSearch,
      openLockerFromSearchSelection,
      openSearchPlaceList,
      queryClient,
      recordSearchHistory,
    ],
  );

  const focusMapOnLockerPin = useCallback(
    (pin?: LockerPinItemResponse, zoom?: number) => {
      if (!pin || !mapInstanceRef.current) {
        return;
      }

      if (pin.pinType === "LOCKER") {
        lastFocusedLockerIdRef.current = pin.lockerId;
      }

      mapCamera.focusOn(
        { lat: pin.latitude, lng: pin.longitude },
        { ...getDetailFocusInsets(), zoom },
      );
    },
    [getDetailFocusInsets, mapCamera.focusOn],
  );

  /** 목록 항목을 눌러 상세를 연다. 목록은 상세 아래에 깔린 채 주소에 남는다. */
  const handleOpenLockerDetail = useCallback(
    (item: SearchLockerResultItem) => {
      const pin = searchLockerItemToPin(item);

      setSelectedMapPin(pin);
      setSelectedMapPinOffset(null);
      if (pin) {
        setLockerDetailQueryOrigin({
          lat: searchCoordinates.lat,
          lng: searchCoordinates.lng,
        });
        focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
      }

      void openLockerDetailById(
        item.lockerId,
        createLockerDetailFromSearchItem(item),
      );
    },
    [
      focusMapOnLockerPin,
      openLockerDetailById,
      searchCoordinates.lat,
      searchCoordinates.lng,
      setSelectedMapPin,
      setSelectedMapPinOffset,
    ],
  );

  /**
   * 핀을 눌러 상세를 연다. 주소는 바로 바꾸고, 시트는 핀이 커지는 애니메이션이 끝난
   * 뒤에 연다.
   *
   * 주소가 먼저 상세를 가리키므로 "주소의 보관함을 아직 안 열었으면 연다" 는
   * 딥링크 처리가 끼어들 수 있다. 그래서 주소를 바꾸기 전에 이 보관함을 처리 중으로
   * 표시해 둔다. 빠뜨리면 애니메이션을 기다리지 않고 시트가 바로 열린다.
   */
  const openLockerDetailAfterPinFocus = useCallback(
    (
      lockerId: number,
      detail: LockerDetailItem | undefined,
      shouldDelay: boolean,
    ) => {
      clearPendingLockerDetailOpen();
      handledOpenLockerIdRef.current = lockerId;
      syncLockerDetailUrl(lockerId);

      if (!shouldDelay) {
        void openLockerDetailById(lockerId, detail, {
          animateOnMount: true,
          syncUrl: false,
        });
        return;
      }

      pendingLockerDetailOpenTimerRef.current = window.setTimeout(() => {
        pendingLockerDetailOpenTimerRef.current = undefined;
        void openLockerDetailById(lockerId, detail, {
          animateOnMount: true,
          syncUrl: false,
        });
      }, DETAIL_SHEET_OPEN_AFTER_MORPH_DELAY_MS);
    },
    [clearPendingLockerDetailOpen, openLockerDetailById, syncLockerDetailUrl],
  );

  const selectedPinId = useMemo(() => {
    if (selectedMapPin) {
      return getPinId(selectedMapPin);
    }
    if (activeLockerId != null) {
      return `LOCKER-${activeLockerId}`;
    }
    if (sheetMode === "detail" && openLockerId != null) {
      return `LOCKER-${openLockerId}`;
    }
    return null;
  }, [selectedMapPin, activeLockerId, openLockerId, sheetMode]);

  const mapSelection = useMemo<MapSelectionValue>(
    () => ({ selectedPinId, selectedPin: selectedMapPin }),
    [selectedPinId, selectedMapPin],
  );

  const shouldRaiseSelectedPinFromMini = useCallback(
    (pin: LockerPinItemResponse | undefined) =>
      sheetMode === "detail" &&
      detailSheetSnapStage === "mini" &&
      pin?.pinType === "LOCKER" &&
      selectedPinId === getPinId(pin),
    [detailSheetSnapStage, selectedPinId, sheetMode],
  );

  const clearNextMapPressSuppression = useCallback(() => {
    if (mapPressSuppressionTimerRef.current !== undefined) {
      window.clearTimeout(mapPressSuppressionTimerRef.current);
      mapPressSuppressionTimerRef.current = undefined;
    }

    shouldIgnoreNextMapPressRef.current = false;
  }, []);

  const suppressNextMapPressForMarkerInteraction = useCallback(() => {
    clearNextMapPressSuppression();
    shouldIgnoreNextMapPressRef.current = true;
    mapPressSuppressionTimerRef.current = window.setTimeout(() => {
      mapPressSuppressionTimerRef.current = undefined;
      shouldIgnoreNextMapPressRef.current = false;
    }, 120);
  }, [clearNextMapPressSuppression]);

  useEffect(
    () => () => {
      clearNextMapPressSuppression();
    },
    [clearNextMapPressSuppression],
  );

  const raiseSelectedPinFromMini = useCallback(
    (pin: LockerPinItemResponse | undefined, offset?: LockerMarkerOffset) => {
      setSelectedMapPin(pin ?? null);
      setSelectedMapPinOffset(offset ?? null);

      if (sheetMode === "detail") {
        requestDetailSheetSnap("half");
        return;
      }

      requestListSheetSnap("half");
    },
    [
      requestDetailSheetSnap,
      requestListSheetSnap,
      sheetMode,
      setSelectedMapPin,
      setSelectedMapPinOffset,
    ],
  );

  const openLockerFromDeepLink = useCallback(
    async (
      lockerId: number,
      options: {
        detailSnap?: LockerDetailSnap;
        focus?: { lat: number; lng: number };
      },
    ) => {
      const pin =
        options.focus != null
          ? createLockerPinAt(lockerId, options.focus.lat, options.focus.lng)
          : undefined;

      pinSelectedInAppRef.current = false;

      if (pin) {
        setSelectedMapPin(pin);
        setSelectedMapPinOffset(null);
        setLockerDetailQueryOrigin({
          lat: pin.latitude,
          lng: pin.longitude,
        });

        if (mapInstanceRef.current) {
          focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
        } else {
          pendingDeepLinkFocusPinRef.current = pin;
        }
      }

      return openLockerDetailById(
        lockerId,
        pin?.pinType === "LOCKER" ? createLockerDetailFromPin(pin) : undefined,
        { detailSnap: options.detailSnap ?? "half", syncUrl: false },
      );
    },
    [
      focusMapOnLockerPin,
      openLockerDetailById,
      setSelectedMapPin,
      setSelectedMapPinOffset,
    ],
  );

  /*
   * 주소가 가리키는 보관함을 아직 열지 않았으면 연다.
   *
   * 링크로 들어왔을 때, 앱 안 딥링크(즐겨찾기 등)로 왔을 때, 기기의 앞으로가기로
   * 상세 칸에 다시 왔을 때가 모두 이 길이다. 앱 안에서 직접 연 상세는 여는 쪽이
   * 먼저 처리 표시를 해 두어 여기서 되풀이하지 않는다.
   */
  useEffect(() => {
    if (openLockerId == null) {
      handledOpenLockerIdRef.current = null;
      return;
    }

    if (handledOpenLockerIdRef.current === openLockerId) {
      return;
    }

    handledOpenLockerIdRef.current = openLockerId;

    const focus =
      focusLat != null && focusLng != null
        ? { lat: focusLat, lng: focusLng }
        : undefined;
    // 딥링크가 붙인 일회용 값이 있을 때만 주소를 다듬는다. 없으면 이미 상세 주소다.
    const hasDeepLinkParams =
      search.openLockerId != null || search.detailSnap != null || focus != null;

    openLockerFromDeepLink(openLockerId, { detailSnap, focus })
      .then((opened) => {
        // 여는 동안 다른 화면으로 갔으면 주소를 상세로 되돌리지 않는다.
        if (!opened || !hasDeepLinkParams) return;

        mapScreenNavigation.replaceSearch((prev) => {
          const rest = withoutOpenLockerParams(prev);
          return rest.locker ? rest : { ...rest, locker: String(openLockerId) };
        });
      })
      .catch((error) => {
        console.error("Failed to open locker detail from deep link:", error);
        handledOpenLockerIdRef.current = null;
        setLockerDetailQueryOrigin(null);
        mapScreenNavigation.replaceSearch(withoutLockerDetailParams);
      });
  }, [
    detailSnap,
    focusLat,
    focusLng,
    mapScreenNavigation.replaceSearch,
    openLockerFromDeepLink,
    openLockerId,
    search.detailSnap,
    search.openLockerId,
  ]);

  /*
   * 지도가 붙으면 딥링크가 가리키는 곳으로 카메라를 맞춘다.
   *
   * 지도에게 `onLoad` 콜백으로 건네지 않는다. 어디를 비출지는 "무엇을 보고 있나"에
   * 딸린 화면의 일이고, 지도가 그것을 받으면 화면 상태에 묶인다. #215 의 1-3 에서
   * 지도는 레이아웃 라우트로 올라가고 이 화면은 `<Outlet>` 자식에 남는다.
   *
   * 붙는 순간 대신 붙은 뒤 한 박자에 맞춘다. 초기 카메라(`mapBootstrap`)가 이미 상세
   * 좌표를 쓰고 있어, 여기서 더하는 것은 시트에 가릴 만큼의 오프셋과 줌이다.
   */
  useEffect(() => {
    if (!mapInstance) {
      return;
    }

    const focus = resolveMapAttachFocus({
      lockerId: lockerIdFromQuery,
      focusedLockerId: focusedDeepLinkLockerIdRef.current,
      // 좌표가 있는지까지 보지 않는다. 비어 있으면 아래에서 기본 좌표로 떨어지는데,
      // 그 판단은 이 조각보다 먼저부터 있던 것이라 여기서 바꾸지 않는다.
      hasDetail: loaderData?.detail != null,
      hasPendingPin: pendingDeepLinkFocusPinRef.current != null,
    });

    if (focus === "detail") {
      focusedDeepLinkLockerIdRef.current = lockerIdFromQuery;
      focusNaverMapOnCoordinates({
        map: mapInstance,
        coordinates: {
          lat: loaderData?.detail?.latitude ?? DEFAULT_SEARCH_COORDINATES.lat,
          lng: loaderData?.detail?.longitude ?? DEFAULT_SEARCH_COORDINATES.lng,
        },
        ...getDetailFocusInsets(),
        zoom: DETAIL_FOCUS_ZOOM,
      });
      return;
    }

    if (focus === "pin") {
      const pin = pendingDeepLinkFocusPinRef.current;
      pendingDeepLinkFocusPinRef.current = null;
      focusMapOnLockerPin(pin ?? undefined, DETAIL_FOCUS_ZOOM);
    }
  }, [
    focusMapOnLockerPin,
    mapInstance,
    lockerIdFromQuery,
    loaderData,
    getDetailFocusInsets,
  ]);

  useEffect(() => {
    if (sheetMode === "detail" && activeLockerId != null) {
      return;
    }

    setLockerDetailQueryOrigin(null);
  }, [activeLockerId, sheetMode]);

  const handleIdlePinSelect = useCallback(
    (
      pinType: "LOCKER" | "PLACE",
      id: number,
      pin?: LockerPinItemResponse,
      offset?: LockerMarkerOffset,
    ) => {
      const canSelectHomeMapPin =
        context === "idle" ||
        (context === "map" &&
          sheetMode === "detail" &&
          mapDetailBack === "idle");

      if (!canSelectHomeMapPin) {
        return;
      }

      suppressNextMapPressForMarkerInteraction();

      if (pinType === "PLACE") {
        focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
        openMapPlaceList(id);
        return;
      }

      setSelectedMapPin(pin ?? null);
      setSelectedMapPinOffset(offset ?? null);
      pinSelectedInAppRef.current = pin != null;
      // 맵 컨텍스트로 진입 시 카메라 고정 해제 (GPS 업데이트에 의한 강제 이동 방지)
      setIsCameraCentered(false);
      const detail =
        pin?.pinType === "LOCKER" ? createLockerDetailFromPin(pin) : undefined;
      const shouldDelayDetailOpen =
        pin != null &&
        (mapCamera.getZoom() ?? DETAIL_FOCUS_ZOOM) < DETAIL_FOCUS_ZOOM;
      focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
      openLockerDetailAfterPinFocus(id, detail, shouldDelayDetailOpen);
    },
    [
      context,
      focusMapOnLockerPin,
      mapDetailBack,
      openLockerDetailAfterPinFocus,
      openMapPlaceList,
      sheetMode,
      suppressNextMapPressForMarkerInteraction,
      mapCamera.getZoom,
      setSelectedMapPin,
      setSelectedMapPinOffset,
    ],
  );

  const handleMapPlaceMarkerSelect = useCallback(
    (
      pinType: "LOCKER" | "PLACE",
      id: number,
      pin?: LockerPinItemResponse,
      offset?: LockerMarkerOffset,
    ) => {
      if (context !== "map") {
        return;
      }

      suppressNextMapPressForMarkerInteraction();

      if (pinType === "PLACE") {
        focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
        openMapPlaceList(id);
        return;
      }

      if (shouldRaiseSelectedPinFromMini(pin)) {
        raiseSelectedPinFromMini(pin, offset);
        return;
      }

      setSelectedMapPin(pin ?? null);
      setSelectedMapPinOffset(offset ?? null);
      const detail =
        pin?.pinType === "LOCKER" ? createLockerDetailFromPin(pin) : undefined;
      const shouldDelayDetailOpen =
        pin != null &&
        (mapCamera.getZoom() ?? DETAIL_FOCUS_ZOOM) < DETAIL_FOCUS_ZOOM;
      focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
      openLockerDetailAfterPinFocus(id, detail, shouldDelayDetailOpen);
    },
    [
      context,
      focusMapOnLockerPin,
      openLockerDetailAfterPinFocus,
      openMapPlaceList,
      raiseSelectedPinFromMini,
      shouldRaiseSelectedPinFromMini,
      suppressNextMapPressForMarkerInteraction,
      mapCamera.getZoom,
      setSelectedMapPin,
      setSelectedMapPinOffset,
    ],
  );

  const handleSearchMarkerSelect = useCallback(
    (
      pinType: "LOCKER" | "PLACE",
      id: number,
      pin?: LockerPinItemResponse,
      offset?: LockerMarkerOffset,
    ) => {
      if (context !== "search") {
        return;
      }

      suppressNextMapPressForMarkerInteraction();

      if (pinType === "PLACE") {
        // 목록에서는 한 칸 들어가고, 상세에서는 형제로 갈아탄다. 상세 값을 함께
        // 걷어내지 않으면 주소는 상세인데 화면은 목록이 된다.
        mapScreenNavigation.goTo((prev) =>
          withPlaceParam(withoutLockerDetailParams(prev), id),
        );
        clearPendingLockerDetailOpen();
        setSelectedLockerDetail(null);
        setSelectedMapPin(null);
        setSelectedMapPinOffset(null);
        setSheetMode("list");
        focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
        return;
      }

      if (shouldRaiseSelectedPinFromMini(pin)) {
        raiseSelectedPinFromMini(pin, offset);
        return;
      }

      const detail =
        pin?.pinType === "LOCKER" ? createLockerDetailFromPin(pin) : undefined;
      setSelectedMapPin(pin ?? null);
      setSelectedMapPinOffset(offset ?? null);
      pinSelectedInAppRef.current = pin != null;
      setLockerDetailQueryOrigin({
        lat: searchCoordinates.lat,
        lng: searchCoordinates.lng,
      });
      const shouldDelayDetailOpen =
        pin != null &&
        (mapCamera.getZoom() ?? DETAIL_FOCUS_ZOOM) < DETAIL_FOCUS_ZOOM;
      focusMapOnLockerPin(pin, DETAIL_FOCUS_ZOOM);
      openLockerDetailAfterPinFocus(id, detail, shouldDelayDetailOpen);
    },
    [
      clearPendingLockerDetailOpen,
      context,
      focusMapOnLockerPin,
      mapScreenNavigation.goTo,
      openLockerDetailAfterPinFocus,
      raiseSelectedPinFromMini,
      searchCoordinates.lat,
      searchCoordinates.lng,
      shouldRaiseSelectedPinFromMini,
      suppressNextMapPressForMarkerInteraction,
      mapCamera.getZoom,
      setSelectedLockerDetail,
      setSelectedMapPin,
      setSelectedMapPinOffset,
      setSheetMode,
    ],
  );

  const handleOpenPlaceResult = useCallback(
    (item: SearchPlaceResultItem) => {
      const pin = searchResultItemsToPins([item])[0];

      if (context === "map") {
        handleMapPlaceMarkerSelect("PLACE", item.placeId, pin);
        return;
      }

      handleSearchMarkerSelect("PLACE", item.placeId, pin);
    },
    [context, handleMapPlaceMarkerSelect, handleSearchMarkerSelect],
  );

  const handleSelectedMapDetailMarkerSelect = useCallback(
    (
      pinType: "LOCKER" | "PLACE",
      _id: number,
      pin?: LockerPinItemResponse,
      offset?: LockerMarkerOffset,
    ) => {
      suppressNextMapPressForMarkerInteraction();

      if (pinType === "LOCKER" && shouldRaiseSelectedPinFromMini(pin)) {
        raiseSelectedPinFromMini(pin, offset);
      }
    },
    [
      raiseSelectedPinFromMini,
      shouldRaiseSelectedPinFromMini,
      suppressNextMapPressForMarkerInteraction,
    ],
  );

  /*
   * 데스크톱: 지도에서 보관함 핀을 누르면 상세를 바로 열지 않고 핀 위에 요약 카드를
   * 띄운다. 카드의 "자세히 보기" 가 원래의 핀 선택(상세 열기)을 그대로 이어 부른다.
   * 카드만으로는 주소를 바꾸지 않는다. 장소 핀과 모바일은 지금처럼 바로 연다.
   */
  const selectPinHandlers = useMemo(() => {
    const presentPinCard =
      (select: SelectMapPin): SelectMapPin =>
      (pinType, id, pin, offset) => {
        /*
         * 데스크톱은 검색 패널 옆으로 핀이 보인다. 핀을 고르면 검색을 닫고 이어 간다.
         *
         * 바로 다른 화면으로 가는 핀(장소 핀)은 검색 칸을 먼저 되감지 않는다. 되감기가
         * 끝난 뒤의 이동은 일반 이동이라, 바꾸기면 지금 칸만 바꾸고 앞쪽 검색 칸을 남겨
         * 앞으로 가기가 떠난 화면과 검색을 다시 연다. 이동(`goTo`)이 시트 칸을 보고
         * 스스로 정리하니 화면만 닫는다. 칸을 떠나면 검색도 닫힌다.
         */
        if (!isDesktopLayout || pinType !== "LOCKER" || !pin) {
          if (isSearchOpen) setIsSearchOpen(false);
          select(pinType, id, pin, offset);
          return;
        }

        // 카드는 주소를 바꾸지 않는다. 칸은 카드에서 이어 갈 이동이 정리하도록 남긴다.
        if (isSearchOpen) {
          setIsSearchOpen(false);
          pinCardKeepsSearchEntryRef.current = true;
        }
        suppressNextMapPressForMarkerInteraction();
        // 기존 핀 선택처럼 내 위치 따라가기를 끈다. 켜 두면 다음 위치 갱신에 지도가
        // 내 위치로 돌아가 방금 띄운 카드가 화면 밖으로 밀린다.
        setIsCameraCentered(false);
        setDesktopPinCard({
          lockerId: id,
          pin,
          offset: offset ?? null,
          openDetail: () => select(pinType, id, pin, offset),
        });
        mapCamera.focusOn({ lat: pin.latitude, lng: pin.longitude });
      };

    return {
      idle: presentPinCard(handleIdlePinSelect),
      search: presentPinCard(handleSearchMarkerSelect),
      mapPlace: presentPinCard(handleMapPlaceMarkerSelect),
      selectedMapDetail: presentPinCard(handleSelectedMapDetailMarkerSelect),
    };
  }, [
    isDesktopLayout,
    isSearchOpen,
    setIsSearchOpen,
    suppressNextMapPressForMarkerInteraction,
    mapCamera.focusOn,
    handleIdlePinSelect,
    handleSearchMarkerSelect,
    handleMapPlaceMarkerSelect,
    handleSelectedMapDetailMarkerSelect,
  ]);

  const handleOpenPinCardDetail = useCallback(() => {
    const card = desktopPinCard;
    pinCardKeepsSearchEntryRef.current = false;
    setDesktopPinCard(null);
    card?.openDetail();
  }, [desktopPinCard]);

  /** 길찾기 팝업도 히스토리 칸을 하나 만들어 기기 뒤로가기로 닫힌다. */
  const handleOpenNavigationPopup = useCallback(() => {
    setNavigationPopupLocker(null);
    setIsNavigationPopupOpen(true);
    mapScreenNavigation.pushSheetEntry("navigationPopup");
  }, [mapScreenNavigation.pushSheetEntry]);

  const handleCorrectionSubmit = useCallback(
    async (item: LockerDetailItem, request: LockerCorrectionRequest) => {
      await postLockerIssueReport(
        item.lockerId,
        toLockerIssueReportRequest(request),
      );
    },
    [],
  );

  const handleShareLockerDetail = useCallback((item: LockerDetailItem) => {
    if (typeof window === "undefined") {
      return;
    }

    const shareUrl = createLockerDeepLinkUrl({
      origin: window.location.origin,
      lockerId: item.lockerId,
    });
    const shareLocale = normalizeLocale(languageTag()) ?? BASE_LOCALE;
    const shareText = createLockerShareText({
      locale: shareLocale,
      url: shareUrl,
      title: item.title,
      address: item.address,
    });

    const copyShareUrlToClipboard = () => {
      if (!navigator.clipboard) {
        console.error(
          "Failed to copy locker detail: Clipboard API is not supported",
        );
        return;
      }

      void navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setShareCopied(true);
        })
        .catch((error) => {
          console.error("Failed to copy locker detail:", error);
        });
    };

    if (navigator.share) {
      void navigator
        .share({
          title: item.title,
          text: shareText,
        })
        .catch((error) => {
          if (error instanceof Error && error.name === "AbortError") {
            return;
          }

          console.error("Failed to share locker detail:", error);
        });
      return;
    }

    copyShareUrlToClipboard();
  }, []);

  const navigationKnownLocation = useMemo(
    () => (permission === "granted" && location ? location : null),
    [permission, location],
  );

  const handleNavigationPopupOpenChange = useCallback(
    (isOpen: boolean) => {
      setIsNavigationPopupOpen(isOpen);
      if (isOpen) {
        mapScreenNavigation.pushSheetEntry("navigationPopup");
      } else {
        mapScreenNavigation.closeSheetEntry("navigationPopup");
      }
    },
    [mapScreenNavigation.closeSheetEntry, mapScreenNavigation.pushSheetEntry],
  );

  /**
   * 상세에서 한 칸 위로. 상세 아래 깔린 화면(목록이나 홈)으로 돌아간다.
   *
   * 돌아갈 곳을 상태로 들지 않는다. 주소의 `q`·`place` 가 상세 아래 깔린 목록이고,
   * 히스토리를 되감으면 그 화면이 나온다.
   */
  const handleBackFromDetail = useCallback(() => {
    const parentTarget = resolveMapScreen(
      resolveParentMapScreen(mapScreenParams),
    ).target;

    setLockerDetailOpensFull(false);
    clearPendingLockerDetailOpen();
    setSelectedLockerDetail(null);
    setSelectedMapPin(null);
    setSelectedMapPinOffset(null);
    setIsNavigationPopupOpen(false);

    if (parentTarget === "idle") {
      clearMapPresentation();
      resetSearchFilters();
      setSheetMode("idle");
    } else {
      void flushLockerSheetMutations();
      setSheetMode("list");
    }

    mapScreenNavigation.goBack();
  }, [
    clearMapPresentation,
    clearPendingLockerDetailOpen,
    flushLockerSheetMutations,
    mapScreenNavigation.goBack,
    mapScreenParams,
    setSelectedLockerDetail,
    setSelectedMapPin,
    setSelectedMapPinOffset,
    setSheetMode,
    resetSearchFilters,
  ]);

  const handleBackFromMapPlaceSheet = useCallback(() => {
    resetMapContext();
  }, [resetMapContext]);

  /**
   * 검색에서 연 장소 목록에서 검색 결과로. 히스토리를 되감으면 장소를 고르기 전의
   * 검색 결과가 나온다.
   *
   * 링크로 바로 들어와 되감을 곳이 없으면 검색창에 남은 글자로 검색 결과를 연다.
   * 장소를 고르며 검색어가 장소 이름으로 바뀌었기 때문이다.
   */
  const handleBackToKeywordList = useCallback(() => {
    void flushLockerSheetMutations();
    const fallbackQuery =
      getSearchQueryIssue(searchDraft) === null
        ? trimSearchQueryDraft(searchDraft)
        : "";
    setSheetMode("list");
    mapScreenNavigation.goBack((parent) =>
      withSearchQueryParam(parent, fallbackQuery),
    );
  }, [
    flushLockerSheetMutations,
    mapScreenNavigation.goBack,
    searchDraft,
    setSheetMode,
  ]);

  /*
   * 주소가 바뀌면 그려진 시트를 따라 맞춘다.
   *
   * 앱 안 버튼은 시트를 먼저 바꾸고 주소를 바꾸므로 여기 올 때는 이미 맞춰져 있다.
   * 기기의 뒤로·앞으로가기는 주소만 바뀌므로 여기서 시트를 맞춘다. 상세는 위의
   * 딥링크 처리가 연다.
   *
   * 주소가 바뀐 순간에만 돈다. 시트가 주소를 잠깐 늦게 따라가는 동안(핀 애니메이션을
   * 기다리는 동안)에 끼어들면 그 지연을 없애 버린다.
   */
  const mapScreenKey = toMapScreenKey(mapScreenParams);
  const appliedMapScreenKeyRef = useRef(mapScreenKey);
  const sheetModeRef = useRef(sheetMode);
  sheetModeRef.current = sheetMode;
  useEffect(() => {
    if (appliedMapScreenKeyRef.current === mapScreenKey) return;
    appliedMapScreenKeyRef.current = mapScreenKey;

    /*
     * 화면을 떠나면 그 화면에서 바꾼 즐겨찾기를 서버에 보낸다. 즐겨찾기는 모아 두었다
     * 화면을 떠날 때 보내는데, 앱 안 버튼만 그 일을 하면 기기 뒤로가기로 떠난 변경은
     * 다른 탭으로 가거나 새로고침할 때 사라진다. 보낼 것이 없으면 아무 일도 없다.
     */
    void flushLockerSheetMutations();

    if (mapScreen.target === "detail") return;

    /*
     * 상세가 아닌 주소로 왔으면 기다리던 상세 열기를 취소한다. 핀이 커지는 애니메이션을
     * 기다리는 동안에는 시트가 아직 목록·홈이라 아래 분기를 모두 건너뛴다. 그때 남은
     * 예약이 나중에 돌아, 뒤로가기로 취소한 상세가 목록·홈 위에 다시 열린다.
     */
    clearPendingLockerDetailOpen();

    if (mapScreen.target === "list") {
      if (
        sheetModeRef.current === "detail" ||
        sheetModeRef.current === "idle"
      ) {
        clearMapPresentation();
        setLockerDetailOpensFull(false);
        setSheetMode("list");
      }
      return;
    }

    if (sheetModeRef.current !== "idle") {
      clearMapPresentation();
      setSheetMode("idle");
    }
  }, [
    clearMapPresentation,
    clearPendingLockerDetailOpen,
    flushLockerSheetMutations,
    mapScreen.target,
    mapScreenKey,
    setSheetMode,
  ]);

  /*
   * 필터 시트는 주소를 바꾸지 않고 히스토리 칸만 하나 만든다. 그래서 기기 뒤로가기가
   * 필터를 닫는다. 필터는 화면의 정체성이 아니라 결과를 거르는 조건이라 주소에 두지
   * 않는다.
   *
   * 앱 안에서 닫을 때(뒤로 버튼, 끌어내리기, 적용)도 그 칸을 되감는다. 새 칸을 만들거나
   * 칸을 남겨 두면, 그 뒤 기기 뒤로가기가 닫은 필터를 다시 열거나 헛걸음한다.
   */
  const closeSearchFilter = useCallback(() => {
    setSheetMode("list");
    mapScreenNavigation.closeSheetEntry("filter");
  }, [mapScreenNavigation.closeSheetEntry, setSheetMode]);

  const handleBackFromSearchFilter = closeSearchFilter;

  /*
   * 데스크톱에서는 상세 카드 옆에 목록이 남아 있어 상세를 연 채로 필터를 누를 수 있다.
   * 필터는 목록 위의 시트 칸이라, 상세 주소 위에 열면 뒤로가기·적용·닫기가 모두
   * 상세 주소에서 목록으로만 돌아가 상세 패널 없는 상세 주소가 남는다. 상세를 먼저
   * 닫아 목록 칸으로 돌아간 뒤 그 위에 필터 칸을 연다. 되감기가 끝난 뒤에 칸을 만드는
   * 순서는 이동 훅이 지킨다.
   */
  const handleOpenSearchFilter = useCallback(() => {
    if (sheetMode === "detail") {
      handleBackFromDetail();
    }
    setSheetMode("filter");
    mapScreenNavigation.pushSheetEntry("filter");
  }, [
    handleBackFromDetail,
    mapScreenNavigation.pushSheetEntry,
    setSheetMode,
    sheetMode,
  ]);

  const handleResetSearchFilter = resetSearchFilters;

  const handleApplySearchFilter = useCallback(
    (filters: SearchFilterAppliedState) => {
      applySearchFilters(filters);
      closeSearchFilter();
    },
    [applySearchFilters, closeSearchFilter],
  );

  /*
   * 기기 뒤로·앞으로가기로 칸이 바뀌면 화면 위의 시트(필터, 검색 오버레이, 길찾기
   * 팝업)를 따라 맞춘다. 떠난 칸의 시트는 닫고, 닿은 칸의 시트는 연다.
   *
   * 칸이 바뀐 순간에만 맞춘다. 첫 렌더의 칸은 건너뛴다. 시트 칸에서 새로고침하면 표시는
   * 남지만 시트는 닫힌 채로 여는 쪽이 자연스럽다.
   */
  const sheetEntry = mapScreenNavigation.sheetEntry;
  const appliedSheetEntryRef = useRef(sheetEntry);
  /** 아래에서 계산하는 표시 중인 상세. 이펙트 안에서 최신 값을 읽으려고 둔다. */
  const displayedLockerDetailRef = useRef<LockerDetailItem | null>(null);
  /**
   * 상세가 뜨면 열어야 하는 길찾기 팝업.
   *
   * 상세 위 팝업 칸으로 여러 칸을 한 번에 건너오면(`history.go(2)`, 브라우저 히스토리
   * 메뉴) 상세는 딥링크 처리가 비동기로 연다. 칸이 바뀐 순간에는 상세가 아직 없어
   * 바로 열면 빈 팝업이 뜨므로, 기억해 두었다가 상세가 뜨면 연다.
   */
  const isNavigationPopupPendingRef = useRef(false);
  useEffect(() => {
    const previous = appliedSheetEntryRef.current;
    if (previous === sheetEntry) return;
    appliedSheetEntryRef.current = sheetEntry;
    isNavigationPopupPendingRef.current = false;

    /*
     * 필터 칸을 떠나 같은 목록으로 돌아올 때만 목록으로 되돌린다. 홈이나 상세로 여러 칸을
     * 건너가면 화면을 맞추는 이펙트가 이미 그 화면의 시트를 정했으니 덮지 않는다.
     */
    if (
      previous === "filter" &&
      sheetModeRef.current === "filter" &&
      mapScreen.target === "list"
    ) {
      setSheetMode("list");
    }
    if (previous === "searchOverlay") setIsSearchOpen(false);
    if (previous === "navigationPopup") setIsNavigationPopupOpen(false);

    /*
     * 다시 열지는 지금 그려진 시트가 아니라 주소가 가리키는 화면으로 판단한다. 아래
     * 화면까지 바뀌는 이동(홈 → 검색 결과 위 필터로 두 칸 앞으로)에서는 같은 렌더에서
     * 화면을 맞추는 이펙트가 시트를 목록으로 바꾸는 중이라, 그려진 시트는 아직 홈이다.
     */
    if (sheetEntry === "filter" && mapScreen.target === "list") {
      setSheetMode("filter");
    }
    if (sheetEntry === "searchOverlay") setIsSearchOpen(true);
    /*
     * 핀 카드에서 연 길찾기 칸. 카드는 주소를 바꾸지 않아 상세 화면이 아니다. 카드에서
     * 고른 보관함을 들고 있으면 그것으로 다시 연다. 열지 않으면 빈 기록 칸이 남는다.
     */
    if (
      sheetEntry === "navigationPopup" &&
      mapScreen.target !== "detail" &&
      navigationPopupLockerRef.current
    ) {
      setIsNavigationPopupOpen(true);
    }
    if (sheetEntry === "navigationPopup" && mapScreen.target === "detail") {
      if (
        sheetModeRef.current === "detail" &&
        canOpenNavigationPopupFor(
          displayedLockerDetailRef.current,
          activeLockerId,
        )
      ) {
        setIsNavigationPopupOpen(true);
      } else {
        isNavigationPopupPendingRef.current = true;
      }
    }
  }, [
    activeLockerId,
    mapScreen.target,
    setIsSearchOpen,
    setSheetMode,
    sheetEntry,
  ]);

  const searchBarBackAction = resolveSearchBarBackAction({
    context,
    listKind,
    sheetMode,
    searchDetailBack,
  });
  const searchBarBackPress =
    searchBarBackAction === "mapPlaceList"
      ? handleBackFromMapPlaceSheet
      : searchBarBackAction === "searchDetail"
        ? handleBackFromDetail
        : searchBarBackAction === "searchFilter"
          ? handleBackFromSearchFilter
          : searchBarBackAction === "searchPlaceList"
            ? handleBackToKeywordList
            : searchBarBackAction === "searchKeywordList"
              ? resetSearchContext
              : undefined;
  const listSheetDismissPress =
    searchBarBackAction === "mapPlaceList"
      ? handleBackFromMapPlaceSheet
      : searchBarBackAction === "searchPlaceList"
        ? handleBackToKeywordList
        : resetSearchContext;

  useEffect(() => {
    if (sheetMode !== "detail" || !lockerDetail) {
      return;
    }

    if (lockerDetail.lockerId !== activeLockerId) {
      return;
    }

    setSelectedLockerDetail((previousDetail) =>
      mergeStoredLockerDetailWithPreviousDistance(lockerDetail, previousDetail),
    );

    if (
      isPendingFocusRef.current &&
      mapInstance &&
      lockerDetail.latitude !== undefined &&
      lockerDetail.longitude !== undefined
    ) {
      isPendingFocusRef.current = false;
      lastFocusedLockerIdRef.current = lockerDetail.lockerId;
      mapCamera.focusOn(
        { lat: lockerDetail.latitude, lng: lockerDetail.longitude },
        getDetailFocusInsets(),
      );
    }
  }, [
    lockerDetail,
    mapInstance,
    sheetMode,
    activeLockerId,
    mapCamera.focusOn,
    setSelectedLockerDetail,
    getDetailFocusInsets,
  ]);

  /*
   * 시트에 그릴 것이 없으면 나간다. 검증을 통과하지 못한 검색어로 들어온 주소 같은
   * 경우다.
   *
   * 시트와 주소가 같은 화면을 가리킬 때만 판단한다. 앱 안 버튼은 시트를 먼저 바꾸고
   * 주소는 다음 커밋에 바뀌어, 그 사이 한 번의 렌더에서는 시트가 목록인데 주소는 아직
   * 홈이다. 그때 판단하면 "그릴 목록이 없다" 로 보고 방금 쌓은 칸까지 되감는다.
   */
  const isSheetOnAddressScreen =
    sheetMode === "detail"
      ? mapScreen.target === "detail"
      : mapScreen.target === "list";
  useEffect(() => {
    if (sheetMode === "idle" || !isSheetOnAddressScreen) {
      return;
    }

    if (openLockerId != null) {
      return;
    }

    if (
      isRenderableSheetSession({
        sheetMode,
        selectedLockerDetail,
        shouldFetchKeywordList,
        shouldFetchPlaceList,
      })
    ) {
      return;
    }

    if (context === "search") {
      resetSearchContext();
      return;
    }

    resetMapContext();
  }, [
    context,
    isSheetOnAddressScreen,
    resetMapContext,
    resetSearchContext,
    selectedLockerDetail,
    sheetMode,
    shouldFetchKeywordList,
    shouldFetchPlaceList,
    openLockerId,
  ]);

  // 카메라 고정(트래킹) 중일 때 위치가 갱신되면 지도 중심 이동.
  // 홈 idle 컨텍스트에서만 동작: 핀 선택·검색 등 비홈 컨텍스트에서는
  // isCameraCentered가 남아있어도 강제 이동하지 않는다 (버그 방지).
  useEffect(() => {
    if (
      isCameraCentered &&
      location &&
      mapInstance &&
      context === "idle" &&
      sheetMode === "idle" &&
      !isSearchOpen
    ) {
      mapCamera.focusOn(location);
    }
  }, [
    isCameraCentered,
    location,
    mapInstance,
    context,
    sheetMode,
    isSearchOpen,
    mapCamera.focusOn,
  ]);

  // mapInstance 는 본문에서 읽지 않는다. 지도가 뒤늦게 준비됐을 때 이 이펙트를 다시
  // 돌리려고 넣은 트리거다. 빼면 검색 결과가 SDK 보다 먼저 온 화면이 결과 범위에 영영
  // 맞지 않는다 — 아래 주석이 말하는 그 경우다.
  // biome-ignore lint/correctness/useExhaustiveDependencies: mapInstance 는 재실행 트리거다
  useEffect(() => {
    if (sheetMode !== "list" && sheetMode !== "filter") {
      fittedSearchBoundsRef.current = null;
      return;
    }

    if (context === "map") {
      fittedSearchBoundsRef.current = null;
      return;
    }

    const bounds = activePlaceId
      ? placeLockersResults?.bounds
      : keywordSearchResults?.bounds;

    if (!bounds) {
      fittedSearchBoundsRef.current = null;
      return;
    }

    // 데스크톱은 결과가 바텀시트가 아니라 왼쪽 패널에 있어 아래쪽을 비울 필요가
    // 없다. 왼쪽은 카메라가 가림 폭만큼 이미 비운다.
    const bottomPadding = isDesktopLayout
      ? undefined
      : getSearchBoundsBottomPadding({
          sheetMode,
          windowHeight,
        });

    // 테마를 바꾸면 지도를 새로 만든다. 그 이유만으로 범위를 다시 맞추면
    // 사용자가 드래그해 둔 위치가 검색 결과 전체 범위로 덮인다. 범위·시트·
    // 화면 높이가 실제로 달라졌을 때만 맞춘다.
    //
    // 무엇을 찾은 결과인지도 함께 본다. 결과가 이전 검색과 같은 외곽 좌표로
    // 나오면 범위만으로는 구분되지 않는데, 두 훅 모두 placeholderData 로 이전
    // 결과를 들고 있어 그 사이 bounds 가 비어 ref 가 풀리는 순간도 없다.
    //
    // 왼쪽 가림 폭도 본다. 결과를 연 채 창을 데스크톱 폭으로 넓히면 카드가 생겨
    // 왼쪽 끝 결과가 카드 밑으로 들어가므로, 새 여백으로 다시 맞춘다.
    const fitSignature = JSON.stringify({
      bounds,
      bottomPadding,
      obscuredLeftPx: mapObscuredLeftPx,
      placeId: activePlaceId ?? null,
      keyword: effectiveSearchQuery,
      filters: searchFilters,
    });
    if (fittedSearchBoundsRef.current === fitSignature) {
      return;
    }
    // 검색 결과가 SDK 보다 먼저 오면 지도가 아직 없어 범위를 못 맞춘다. 그때도
    // 기록해 버리면 지도가 준비돼 다시 돌 때 같은 시그니처로 걸러져, ?q= 로 연
    // 화면이 결과 범위에 영영 맞지 않는다.
    const didFitBounds = mapCamera.fitBounds(bounds, { bottomPadding });
    if (!didFitBounds) {
      return;
    }

    fittedSearchBoundsRef.current = fitSignature;
  }, [
    keywordSearchResults?.bounds,
    placeLockersResults?.bounds,
    activePlaceId,
    effectiveSearchQuery,
    searchFilters,
    sheetMode,
    windowHeight,
    mapObscuredLeftPx,
    isDesktopLayout,
    context,
    mapInstance,
    mapCamera.fitBounds,
  ]);

  const shouldRenderMapControls = shouldShowMapControls({
    isMapLoading,
    hasMapError,
    hasMapInstance: !!mapInstance,
  });
  const shouldRenderHomeSearchBar = shouldShowHomeSearchBar({ hasMapError });
  const isSearchFilterActive =
    searchFilters.regionActive ||
    searchFilters.sizeActive ||
    searchFilters.placeTypeActive;
  const isPlaceListScope = activePlaceId != null;
  const searchBottomSheetItems = isPlaceListScope
    ? (placeLockersResults?.lockers ?? [])
    : (keywordSearchResults?.items ?? []);

  const searchBottomSheetDisplayItems = useMemo((): SearchResultItem[] => {
    if (isPlaceListScope) {
      return applyFavoriteOverlayToLockerItems(
        searchBottomSheetItems as SearchLockerResultItem[],
        favoriteSession.getEffectiveIsFavorite,
      );
    }

    return applyFavoriteOverlayToSearchResultItems(
      searchBottomSheetItems as SearchResultItem[],
      favoriteSession.getEffectiveIsFavorite,
    );
  }, [
    favoriteSession.getEffectiveIsFavorite,
    isPlaceListScope,
    searchBottomSheetItems,
  ]);

  const displayedLockerDetail = useMemo(() => {
    const detailBase = lockerDetail
      ? mergeDisplayLockerDetailWithPreviousDistance(
          lockerDetail,
          selectedLockerDetail,
        )
      : selectedLockerDetail;

    if (!detailBase) {
      return null;
    }

    const withFavorite = applyFavoriteOverlayToLockerDetail(
      detailBase,
      favoriteSession.getEffectiveIsFavorite,
    );

    return withFavorite;
  }, [
    favoriteSession.getEffectiveIsFavorite,
    lockerDetail,
    selectedLockerDetail,
  ]);

  /*
   * 핀 카드가 보여 줄 상세. 상세 패널과 같은 조건으로 받아, 카드에서 "자세히 보기" 로
   * 넘어가면 받아 둔 응답을 그대로 쓴다.
   */
  /*
   * 원점은 "자세히 보기" 가 상세를 열며 쓰는 것과 같은 지금 좌표다. 앞서 연 상세의
   * 원점(lockerDetailQueryOrigin)이 남아 있어도 따르지 않는다. 그 원점으로 받으면
   * 자세히 보기의 조회 키와 달라져 같은 보관함을 한 번 더 받는다.
   */
  const pinCardDetailParams = useMemo(() => {
    if (!desktopPinCard) return null;

    return {
      lockerId: desktopPinCard.lockerId,
      lat: searchCoordinates.lat,
      lng: searchCoordinates.lng,
    };
  }, [desktopPinCard, searchCoordinates]);
  const {
    data: pinCardDetail,
    isError: isPinCardDetailError,
    refetch: refetchPinCardDetail,
  } = useLockerDetail(pinCardDetailParams);
  const pinCardLocker = useMemo(() => {
    if (!desktopPinCard) return null;

    const base =
      pinCardDetail?.lockerId === desktopPinCard.lockerId
        ? pinCardDetail
        : desktopPinCard.pin.pinType === "LOCKER"
          ? createLockerDetailFromPin(desktopPinCard.pin)
          : null;
    return base
      ? applyFavoriteOverlayToLockerDetail(
          base,
          favoriteSession.getEffectiveIsFavorite,
        )
      : null;
  }, [desktopPinCard, pinCardDetail, favoriteSession.getEffectiveIsFavorite]);
  const hasPinCardDetail =
    desktopPinCard !== null &&
    pinCardDetail?.lockerId === desktopPinCard.lockerId;
  /* 받은 상세가 없을 때만 실패를 알린다. 다시 받다가 실패해도 받아 둔 상세는 보여 준다. */
  const isPinCardError =
    desktopPinCard !== null && !hasPinCardDetail && isPinCardDetailError;
  const isPinCardLoading =
    desktopPinCard !== null && !hasPinCardDetail && !isPinCardDetailError;

  const handleNavigateFromPinCard = useCallback(
    (locker: LockerDetailItem) => {
      // 팝업 칸을 만들며 남은 검색 칸을 되감는다(시트 칸은 겹치지 않는다).
      pinCardKeepsSearchEntryRef.current = false;
      handleOpenNavigationPopup();
      setNavigationPopupLocker(locker);
    },
    [handleOpenNavigationPopup],
  );

  /*
   * 핀 카드를 닫는 때. 화면(주소)이 바뀌거나, 검색을 열거나, 모바일 폭으로 줄면 닫는다.
   * 주소가 바뀌는 순간에는 카드가 가리키던 맥락이 사라진다.
   */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 주소가 바뀐 것 자체가 닫을 신호다
  useEffect(() => {
    // 주소를 바꾼 이동이 남은 검색 칸도 정리했다.
    pinCardKeepsSearchEntryRef.current = false;
    setDesktopPinCard(null);
  }, [mapScreenKey]);

  useEffect(() => {
    if (!isDesktopLayout || isSearchOpen) setDesktopPinCard(null);
  }, [isDesktopLayout, isSearchOpen]);

  // 이동 없이 카드만 닫으면(지도 누름·Esc) 남겨 둔 검색 칸을 되감는다.
  useEffect(() => {
    if (desktopPinCard || !pinCardKeepsSearchEntryRef.current) return;
    pinCardKeepsSearchEntryRef.current = false;
    mapScreenNavigation.closeSheetEntry("searchOverlay");
  }, [desktopPinCard, mapScreenNavigation.closeSheetEntry]);

  displayedLockerDetailRef.current = displayedLockerDetail;

  // 기다리던 길찾기 팝업을 상세가 뜨면 연다(위 시트 이펙트 참고).
  useEffect(() => {
    if (!isNavigationPopupPendingRef.current) return;
    if (sheetMode !== "detail") return;
    if (!canOpenNavigationPopupFor(displayedLockerDetail, activeLockerId)) {
      return;
    }

    isNavigationPopupPendingRef.current = false;
    setIsNavigationPopupOpen(true);
  }, [activeLockerId, displayedLockerDetail, sheetMode]);

  /*
   * 앱 안에서 연 상세의 탭 제목. 상세 라우트의 머리는 서버에서만 가져온 상세로
   * 만들어, 앱 안 이동에서는 서비스 공통 제목이 남는다. 화면이 받은 상세로 채운다.
   * 서버가 그린 첫 화면의 제목과 같은 문구를 쓴다.
   */
  const lockerDetailDocumentTitle =
    mapScreen.target === "detail" &&
    displayedLockerDetail?.lockerId === activeLockerId &&
    displayedLockerDetail.title
      ? m.seo_locker_detail_title(
          { name: displayedLockerDetail.title },
          { locale: normalizeLocale(languageTag()) ?? BASE_LOCALE },
        )
      : null;
  /*
   * 같은 상세 안의 이동(슬러그 정리)에도 라우터가 공통 제목으로 머리를 다시 그린다.
   * 머리는 이동이 끝난 뒤에 다시 그려지므로, 시작할 때 바뀌는 위치가 아니라 끝나서
   * 확정된 위치를 계기로 삼는다. 앞의 것을 쓰면 제목을 먼저 적용하고 라우터가 덮는다.
   */
  const resolvedHistoryEntryKey = useRouterState({
    select: (state) =>
      (state.resolvedLocation?.state as { key?: string } | undefined)?.key,
  });
  useDocumentTitle(lockerDetailDocumentTitle, resolvedHistoryEntryKey);

  /**
   * 지금 화면에 실제로 떠 있는 시트. 시트 렌더 조건과 같은 함수를 쓴다.
   *
   * sheetMode 만 보면 검색 오버레이가 덮거나 상세에 그릴 내용이 없어 시트가
   * 사라진 동안에도 컨트롤이 없는 시트 윗변에 그대로 떠 있었다.
   */
  const visibleSheetKind = resolveVisibleSheetKind({
    sheetMode,
    isMapLoading,
    hasMapError,
    isSearchOpen,
    hasDetailContent: displayedLockerDetail !== null,
  });
  /*
   * 데스크톱에서는 목록 위에서 연 상세를 목록 옆 카드로 띄우고 목록은 그대로 둔다.
   * 모바일은 한 번에 시트 하나라 상세가 목록을 덮는다.
   */
  const isDesktopDetailBesideList =
    isDesktopLayout && visibleSheetKind === "detail" && isListUnderDetail;

  // 닫기 버튼과 같은 길로 닫아, 히스토리 칸이 버튼으로 닫을 때와 똑같이 정리된다.
  const handleEscape = () => {
    const action = resolveMapEscapeAction({
      isSearchOpen,
      isPinCardOpen: desktopPinCard !== null,
      isFilterOpen: sheetMode === "filter",
      isDetailOpen: visibleSheetKind === "detail",
    });

    if (action === "closeSearch") handleCloseSearch();
    if (action === "closePinCard") setDesktopPinCard(null);
    if (action === "closeFilter") closeSearchFilter();
    if (action === "closeDetail") handleBackFromDetail();
  };
  // 지도 오류 안내가 뜬 동안에는 아래 화면이 가려져 있어, 보이지 않는 것을 닫지 않는다.
  useEscapeKey(handleEscape, isDesktopLayout && !hasMapError);
  // 스켈레톤은 하이드레이션 전에도 그려지므로 라이브 오프셋을 쓸 수 없다.
  // 시트가 아직 없는 단계라 정적 계산이 맞고, 실제 컨트롤로 넘어갈 때는 이미
  // 시트가 자리를 잡아 두 값이 같은 위치를 가리킨다.
  const sheetVisibleHeight = !hasMeasuredViewport
    ? null
    : visibleSheetKind === "detail"
      ? detailSheetVisibleHeight
      : visibleSheetKind === "list"
        ? listSheetVisibleHeight
        : null;
  /*
   * 화면이 지도를 얼마나 가리는지. 지금은 시트뿐이라 하단만 채워진다.
   *
   * 전환 뒤에는 이 값을 레이아웃 라우트가 자식에게서 받아 쥔다. 소비하는 쪽은
   * 무엇이 가리는지 몰라도 되고, 넓은 화면에서 좌측 패널을 쓰면 같은 자리에
   * left 가 채워진다.
   */
  const mapObscuredInset = isDesktopLayout
    ? createMapInset({ left: mapObscuredLeftPx })
    : createBottomMapInset(sheetVisibleHeight);
  const mapControlBottom = resolveMapControlBottomPx({
    baseBottomPx: MAP_CONTROL_FALLBACK_BOTTOM_PX,
    obscuredInset: mapObscuredInset,
    windowHeightPx: windowHeight,
    extraStackHeightPx: mapControlExtraStackHeight,
    safeAreaInsetTopPx: safeAreaInsetTop,
  });

  /**
   * 컨트롤을 시트 위로 밀어 올릴 단계인지. 단계가 바뀔 때만 정하고 프레임마다 다시
   * 계산하지 않는다. 라이브 오프셋으로 판정하면 드래그 중 컨트롤이 깜빡인다.
   *
   * full 도 자리가 있으면 밀어 올린다. 상세 시트의 full 은 콘텐츠가 짧으면 화면을
   * 다 덮지 못해 위에 지도가 남는데, 거기서도 새로고침·내 위치를 쓸 수 있어야 한다.
   * 자리가 없으면 resolveMapControlBottomPx 가 null 을 줘 숨겨진다.
   * dismiss 와 filter 시트는 시트 쪽이 null 을 준다.
   */
  const isMapControlRaised = sheetVisibleHeight !== null;
  /**
   * 시트 윗변을 따라갈지. 밀어 올릴 단계가 아니어도 시트가 아직 움직이는 중이면
   * 계속 따라간다.
   *
   * 시트는 스프링을 시작하자마자 단계를 바꾼다. 단계만 보면 하프에서 full 로
   * 스냅할 때 컨트롤이 손을 떼는 순간 기본 위치로 툭 떨어지고, 시트는 그 뒤에
   * 300ms 동안 올라온다. 안착한 뒤에 넘기면 그 구간이 없다.
   *
   * 시트가 아예 없는 동안은 따라갈 대상이 없다. 애니메이션 도중에 시트가
   * 사라져 isSettled 가 false 로 굳는 경우도 여기서 걸러진다.
   */
  const shouldTrackSheet =
    visibleSheetKind !== null && (isMapControlRaised || !isSheetSettled);

  /**
   * 시트가 사라진 뒤에도 오프셋이 과거 값에 멈춰 있으면 컨트롤이 없는 시트 위에
   * 떠 있게 된다. 밀어 올릴 단계가 아니면 "차지하는 높이 0" 으로 되돌린다.
   *
   * 안착 여부도 함께 되돌린다. 시트가 애니메이션 도중에 사라지면 마지막으로 받은
   * false 가 그대로 굳어, 다음에 시트가 없는 동안에도 추적이 켜진 것으로 남는다.
   */
  useEffect(() => {
    if (!shouldTrackSheet) {
      sheetLiveOffset.set(SHEET_OFFSET_NONE_PX);
      sheetMountProgress.set(1);
      setIsSheetSettled(true);
    }
  }, [shouldTrackSheet, sheetLiveOffset, sheetMountProgress]);

  /**
   * 시트가 사라지면 실측 높이도 시트와 함께 버린다.
   *
   * 이 값은 시트가 콜백으로 올려 주는 것이라 시트가 없는 동안에는 갱신될 길이
   * 없다. 남겨 두면 다음에 시트가 뜰 때 지난 단계의 높이로 컨트롤이 먼저
   * 뛰어오른다. 마운트 첫 프레임에 기본 위치로 튀지 않도록 null 이 아니라 각
   * 시트의 하프 높이로 되돌린다.
   */
  useEffect(() => {
    if (visibleSheetKind !== null) {
      return;
    }

    setListSheetVisibleHeight(
      resolveSearchListStageVisibleHeight("half", windowHeight),
    );
    setDetailSheetVisibleHeight(resolveDetailSheetVisibleHeight("half"));
    /*
     * 두 세터는 useSheetStageSession 을 통과한 useState 반환이라 identity 가
     * 바뀌지 않는다. 의존성에 적어도 이 이펙트가 더 자주 돌지 않는다.
     */
  }, [
    visibleSheetKind,
    windowHeight,
    setListSheetVisibleHeight,
    setDetailSheetVisibleHeight,
  ]);

  const isSearchListLoading = shouldShowSearchListLoading({
    isPlaceListScope,
    shouldFetchPlaceList,
    shouldFetchKeywordList,
    isPlaceLockersPending,
    isKeywordSearchPending,
  });
  const isSearchListError = isPlaceListScope
    ? isPlaceLockersError
    : isKeywordSearchError;
  const refetchSearchList = isPlaceListScope
    ? refetchPlaceLockers
    : refetchKeywordSearch;
  const selectedMapDetailPins = useMemo(() => {
    if (context !== "map" || sheetMode !== "detail") {
      return [];
    }

    if (selectedMapPin) {
      return [
        selectedMapPin.pinType === "LOCKER" && selectedMapPin.lockerId != null
          ? {
              ...selectedMapPin,
              isFavorite: favoriteSession.getEffectiveIsFavorite(
                selectedMapPin.lockerId,
                displayedLockerDetail?.lockerId === selectedMapPin.lockerId
                  ? displayedLockerDetail.isFavorite
                  : (selectedMapPin.isFavorite ?? undefined),
              ),
            }
          : selectedMapPin,
      ];
    }

    if (
      selectedLockerDetail?.lockerId == null ||
      selectedLockerDetail.latitude === undefined ||
      selectedLockerDetail.longitude === undefined
    ) {
      return [];
    }

    return [
      {
        pinType: "LOCKER" as const,
        lockerId: selectedLockerDetail.lockerId,
        placeId: null,
        latitude: selectedLockerDetail.latitude,
        longitude: selectedLockerDetail.longitude,
        isFavorite:
          displayedLockerDetail?.lockerId === selectedLockerDetail.lockerId
            ? (displayedLockerDetail.isFavorite ?? null)
            : (selectedLockerDetail.isFavorite ?? null),
        lockerCount: null,
        pinCount: null,
        bounds: null,
      },
    ];
  }, [
    context,
    displayedLockerDetail,
    favoriteSession.getEffectiveIsFavorite,
    selectedLockerDetail,
    selectedMapPin,
    sheetMode,
  ]);
  const markerLayer = resolveMapMarkerLayer({
    context,
    sheetMode,
    isSearchCoveringMap: isSearchOpen && !isDesktopLayout,
    searchDetailBack,
    mapDetailBack,
    hasSelectedMapPin: selectedMapPin !== null,
    selectedMapDetailPinCount: selectedMapDetailPins.length,
  });
  const searchMarkerListKind =
    sheetMode === "detail" ? searchDetailBack?.listKind : listKind;
  const shouldUseKeywordSearchPinLayer =
    markerLayer === "search" &&
    searchMarkerListKind === "keyword" &&
    keywordSearchParams !== null;
  const selectedPinPreservedOffsets = useMemo(() => {
    if (!selectedPinId || !selectedMapPinOffset) {
      return undefined;
    }

    return new Map([[selectedPinId, selectedMapPinOffset]]);
  }, [selectedPinId, selectedMapPinOffset]);
  const searchListSheetKey =
    context === "search" && listKind === "keyword"
      ? `search-keyword-${effectiveSearchQuery}`
      : `${context}-${listKind ?? "none"}-${activePlaceId ?? "none"}`;
  /**
   * 지금 떠 있는 시트 인스턴스의 식별자. 목록은 리마운트 키를, 상세는 보관함
   * id 를 쓴다. 시트가 새로 마운트되는 기준과 같아야 이전 인스턴스의 프레임을
   * 가려낼 수 있다.
   */
  const visibleSheetToken =
    visibleSheetKind === "list"
      ? `list:${searchListSheetKey}`
      : visibleSheetKind === "detail" && displayedLockerDetail
        ? `detail:${displayedLockerDetail.lockerId}`
        : null;
  visibleSheetTokenRef.current = visibleSheetToken;
  const handleListSheetLiveOffsetChange = useCallback(
    (state: LockerDetailSheetLiveOffsetState) =>
      applySheetLiveOffset(`list:${searchListSheetKey}`, state),
    [applySheetLiveOffset, searchListSheetKey],
  );
  const detailSheetToken = displayedLockerDetail
    ? `detail:${displayedLockerDetail.lockerId}`
    : null;
  const handleDetailSheetLiveOffsetChange = useCallback(
    (state: LockerDetailSheetLiveOffsetState) => {
      if (detailSheetToken === null) {
        return;
      }

      applySheetLiveOffset(detailSheetToken, state);
    },
    [applySheetLiveOffset, detailSheetToken],
  );
  // searchListSheetKey 는 본문에서 읽지 않는다. 다른 목록으로 바뀌면 스냅
  // 단계를 하프로 되돌리려고 넣은 트리거다. 빼면 직전 목록의 단계가 남는다.
  // biome-ignore lint/correctness/useExhaustiveDependencies: searchListSheetKey 는 초기화 트리거다
  useEffect(() => {
    if (sheetMode === "list") {
      setListSheetSnapStage("half");
      clearListSheetSnapRequest();
    }
  }, [clearListSheetSnapRequest, searchListSheetKey, sheetMode]);

  // activeLockerId 는 본문에서 읽지 않는다. 다른 보관함을 열면 스냅 단계를
  // 다시 정하려고 넣은 트리거다. 빼면 직전 보관함의 단계로 열린다(#157).
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeLockerId 는 초기화 트리거다
  useEffect(() => {
    if (sheetMode === "detail") {
      setDetailSheetSnapStage(lockerDetailOpensFull ? "full" : "half");
      clearDetailSheetSnapRequest();
    }
  }, [
    activeLockerId,
    clearDetailSheetSnapRequest,
    lockerDetailOpensFull,
    sheetMode,
  ]);

  const handleMapPress = useCallback(() => {
    setTimeout(() => {
      if (shouldIgnoreNextMapPressRef.current) {
        clearNextMapPressSuppression();
        return;
      }

      /*
       * 검색 화면에서 지도를 누르면 검색을 닫는다. 데스크톱은 검색이 패널이라 지도가
       * 보이는데, 뒤로가기 말고는 빠져나갈 길이 없었다. 모바일은 검색이 지도를 덮어
       * 여기까지 오지 않는다.
       */
      if (isSearchOpen) {
        handleCloseSearch();
        return;
      }

      // 핀 카드가 떠 있으면 지도 클릭은 카드만 닫는다.
      if (desktopPinCard) {
        setDesktopPinCard(null);
        return;
      }

      if (
        (context === "search" || context === "map") &&
        sheetMode === "list" &&
        !isSearchOpen &&
        listSheetSnapStage === "half"
      ) {
        requestListSheetSnap("mini");
        return;
      }

      if (
        (context === "search" || context === "map") &&
        sheetMode === "detail" &&
        !isSearchOpen &&
        detailSheetSnapStage === "half"
      ) {
        requestDetailSheetSnap("mini");
      }
    }, 20);
  }, [
    context,
    clearNextMapPressSuppression,
    desktopPinCard,
    detailSheetSnapStage,
    handleCloseSearch,
    isSearchOpen,
    listSheetSnapStage,
    requestDetailSheetSnap,
    requestListSheetSnap,
    sheetMode,
  ]);

  const handleMapPressRef = useRef(handleMapPress);
  handleMapPressRef.current = handleMapPress;

  // 지도가 알리는 누름을 듣는다. 지도에게 이 핸들러를 직접 건네지 않는 이유는
  // useMapPressBus 주석에 적었다.
  useEffect(
    () => subscribeMapPress(() => handleMapPressRef.current()),
    [subscribeMapPress],
  );

  // 지도 드래그 시 카메라 고정 해제 (GPS 유지), 바텀시트 snap 다운
  // 방향 트래킹은 드래그 후에도 유지된다 (Q1 결정 사항: 아이콘 방향 표시 유지).
  useEffect(() => {
    const maps = typeof window !== "undefined" ? window.naver?.maps : null;

    if (!mapInstance || !maps?.Event) return;

    const listener = maps.Event.addListener(mapInstance, "dragstart", () => {
      hasUserMovedMapBeforeInitialGpsRef.current = true;
      setIsCameraCentered(false); // 카메라 고정 해제 (위치 추적 중단)
      // stopOrientationTracking()은 호출하지 않음 → 방향 트래킹 유지
      isPendingFocusRef.current = false;
      mapInstance.setCenter(mapInstance.getCenter());
      handleMapPressRef.current();
    });

    return () => {
      maps.Event.removeListener(listener);
    };
  }, [mapInstance]);
  const handleClusterClick = useCallback(
    (bounds: LockerBoundsRaw) => {
      suppressNextMapPressForMarkerInteraction();
      focusNaverMapOnClusterBounds({
        map: mapInstance,
        bounds,
        leftPadding:
          CLUSTER_FIT_BOUNDS_HORIZONTAL_PADDING_PX + mapObscuredLeftPx,
      });
    },
    [mapInstance, mapObscuredLeftPx, suppressNextMapPressForMarkerInteraction],
  );

  return (
    <main className={pageWrapper}>
      <HomeHeader
        profileImageUrl={user?.profileImageUrl ?? ""}
        onProfilePress={() =>
          isDesktopLayout
            ? openDesktopSettings()
            : navigate({ to: "/settings" })
        }
        onLogoPress={resetSearchContext}
        mapColorScheme={mapColorScheme}
        onMapColorSchemePress={toggleMapColorScheme}
        isMapColorSchemeResolved={isMapColorSchemeResolved}
        isProfileResolved={isProfileResolved}
      />
      {shouldRenderHomeSearchBar ? (
        <HomeSearchBar
          onOpenSearch={handleOpenSearch}
          onBackPress={searchBarBackPress}
          onCloseSearchContext={handleExitSearchContext}
          searchQuery={effectiveSearchQuery}
          showBackButton={searchBarBackPress !== undefined}
          isSearchContextActive={context === "search"}
        />
      ) : null}

      <MapSelectionProvider value={mapSelection}>
        <HomeMapMarkers
          layer={markerLayer}
          isMapReady={!isMapLoading}
          keywordSearchParams={
            shouldUseKeywordSearchPinLayer ? keywordSearchParams : null
          }
          pins={{
            search: searchResultPins,
            mapPlace: mapPlacePins,
            selectedMapDetail: selectedMapDetailPins,
          }}
          onSelectPin={selectPinHandlers}
          onClusterClick={handleClusterClick}
          resolveEffectiveFavorite={favoriteSession.getEffectiveIsFavorite}
          spreadCenter={
            (markerLayer === "mapPlace" ||
              (markerLayer === "search" && listKind === "place")) &&
            lastValidSpreadCenterRef.current?.placeId === activePlaceId
              ? {
                  lat: lastValidSpreadCenterRef.current.latitude,
                  lng: lastValidSpreadCenterRef.current.longitude,
                }
              : undefined
          }
          preservedOffsets={selectedPinPreservedOffsets}
        />
      </MapSelectionProvider>
      {desktopPinCard && pinCardLocker ? (
        <MapAnchoredOverlay
          map={mapInstance}
          position={{
            lat: desktopPinCard.pin.latitude,
            lng: desktopPinCard.pin.longitude,
          }}
        >
          <LockerPinCard
            locker={pinCardLocker}
            isLoading={isPinCardLoading}
            isError={isPinCardError}
            onRetry={() => void refetchPinCardDetail()}
            offset={desktopPinCard.offset}
            // 로그인 전에도 ☆ 를 둔다. 누르면 즐겨찾기 처리가 로그인 창을 띄운다.
            canFavorite
            onFavoriteChange={(item, next) =>
              favoriteSession.handleDetailFavoriteChange(
                item,
                next,
                pinCardDetail?.isFavorite,
              )
            }
            onNavigate={handleNavigateFromPinCard}
            onOpenDetail={handleOpenPinCardDetail}
          />
        </MapAnchoredOverlay>
      ) : null}
      {/*
        배치 불가(null)면 스켈레톤도 내보내지 않는다. 실제 컨트롤은 바로 아래
        분기에서 숨겨지므로, 스켈레톤만 남기면 지도가 준비되는 순간 버튼이 사라진다.
      */}
      {isMapLoading &&
      !hasMapError &&
      !isRefreshing &&
      mapControlBottom !== null ? (
        <MapControlsSkeleton bottomPx={mapControlBottom} />
      ) : (shouldRenderMapControls || isRefreshing) &&
        mapControlBottom !== null ? (
        <HomeMapControls
          bottom={
            isDesktopLayout ? mapControlBaseBottom : mapControlRaisedBottom
          }
          isMapReady={!!mapInstance}
          isRefreshing={isRefreshing}
          isRefreshSpinning={isRefreshSpinning}
          refreshCooldownRemaining={refreshCooldownRemaining}
          onRefresh={handleRefreshMap}
          permission={permission}
          isCameraCentered={isCameraCentered}
          isLocating={isLocating}
          isMyLocationPending={isMyLocationPending}
          isOrientationTracking={isOrientationTracking}
          onMyLocation={handleMyLocation}
          onTimerSelect={handleTimerControlSelect}
        />
      ) : null}

      {isLocationRequestInterrupted && !isLocationRecoveryNoticeDismissed ? (
        <div className={mapSnackbarPositioner}>
          <Snackbar
            actionLabel={m.home_location_interrupted_notice_action()}
            closeAriaLabel={m.home_location_interrupted_notice_close_aria()}
            onAction={reloadForLocationRecovery}
            onClose={handleDismissLocationRecoveryNotice}
          >
            {m.home_location_interrupted_notice()}
          </Snackbar>
        </div>
      ) : null}

      {isWelcomeSnackbarVisible ? (
        <div className={mapSnackbarPositioner}>
          <Snackbar
            variant="light"
            actionLabel={m.settings_service_guide()}
            closeAriaLabel={m.home_welcome_snackbar_close_aria()}
            onAction={handleWelcomeSnackbarAction}
            onClose={dismissWelcomeSnackbar}
          >
            {m.home_welcome_snackbar()}
          </Snackbar>
        </div>
      ) : null}

      <Popup
        isOpen={isLocationPopupOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeLocationPopup();
        }}
        titleText={m.home_location_permission_title()}
        helperText={m.home_location_permission_helper()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: closeLocationPopup,
        }}
      />

      <Popup
        isOpen={isLocationErrorPopupOpen}
        onOpenChange={setIsLocationErrorPopupOpen}
        titleText={m.home_location_error_title()}
        helperText={m.home_location_error_helper()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: () => setIsLocationErrorPopupOpen(false),
        }}
      />

      <Popup
        isOpen={isOrientationDeniedPopupOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) setIsOrientationDeniedPopupOpen(false);
        }}
        titleText={m.home_orientation_permission_title()}
        helperText={m.home_orientation_permission_helper()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: () => setIsOrientationDeniedPopupOpen(false),
        }}
      />

      {visibleSheetKind === "list" || isDesktopDetailBesideList ? (
        <SearchListBottomSheet
          key={searchListSheetKey}
          searchQuery={effectiveSearchQuery}
          items={searchBottomSheetDisplayItems}
          placeName={activePlaceName}
          appLanguage={normalizeLocale(languageTag()) ?? BASE_LOCALE}
          isFilterActive={isSearchFilterActive}
          appliedFilters={searchFilters}
          onAppliedFiltersChange={applySearchFilters}
          isLoading={isSearchListLoading}
          isError={isSearchListError}
          onRetry={() => void refetchSearchList()}
          onOpenFilter={handleOpenSearchFilter}
          onResetFilter={handleResetSearchFilter}
          selectedLockerId={isDesktopDetailBesideList ? activeLockerId : null}
          onLockerPress={handleOpenLockerDetail}
          onPlacePress={handleOpenPlaceResult}
          onFavoriteChange={favoriteSession.handleSearchFavoriteChange}
          animateOnMount
          onDismiss={listSheetDismissPress}
          snapRequest={listSheetSnapRequest}
          onSnapStageChange={handleListSheetSnapStageChange}
          onLiveOffsetChange={handleListSheetLiveOffsetChange}
        />
      ) : null}

      {/*
        지도가 뜨기 전에는 상세 시트가 없다. 서버 로더가 가져온 상세가 있으면 그 자리에
        요약을 보여 준다. 서버 HTML 에도 실려 크롤러가 읽는다. 시트가 올라오면 내린다.
      */}
      {isMapLoading &&
      !hasMapError &&
      visibleSheetKind !== "detail" &&
      loaderData.detail ? (
        <LockerDetailPreviewCard locker={loaderData.detail} />
      ) : null}

      {visibleSheetKind === "detail" && displayedLockerDetail ? (
        <LockerDetailBottomSheet
          locker={displayedLockerDetail}
          loadState={lockerDetailLoadState}
          onRetry={() => void refetchLockerDetail()}
          onFavoriteChange={
            lockerDetail
              ? (item, next) =>
                  favoriteSession.handleDetailFavoriteChange(
                    item,
                    next,
                    lockerDetail.isFavorite,
                  )
              : undefined
          }
          onBack={handleBackFromDetail}
          onShare={handleShareLockerDetail}
          onNavigate={handleOpenNavigationPopup}
          onCorrectionSubmit={handleCorrectionSubmit}
          isFavoriteActionVisible={isAuthenticated}
          initialSnapPoint={
            lockerDetailOpensFull ? LOCKER_DETAIL_FULL_TOP_OFFSET : undefined
          }
          animateOnMount={lockerDetailAnimatesOnMount}
          snapRequest={detailSheetSnapRequest}
          onSnapStageChange={handleDetailSheetSnapStageChange}
          onLiveOffsetChange={handleDetailSheetLiveOffsetChange}
          shouldOpenTimer={
            timerAutoOpenLockerId === displayedLockerDetail.lockerId
          }
          onTimerAutoOpenHandled={handleTimerAutoOpenHandled}
          desktopPlacement={isDesktopDetailBesideList ? "beside" : "attached"}
        />
      ) : null}

      <NavigationPlatformPopup
        isOpen={isNavigationPopupOpen}
        locker={
          isNavigationPopupOpen && navigationPopupLocker
            ? navigationPopupLocker
            : displayedLockerDetail
        }
        knownLocation={navigationKnownLocation}
        onOpenChange={handleNavigationPopupOpenChange}
      />

      {!isMapLoading &&
      !hasMapError &&
      sheetMode === "filter" &&
      !isSearchOpen ? (
        <SearchFilterBottomSheet
          initialFilters={searchFilters}
          onCollapseToResults={closeSearchFilter}
          onReset={handleResetSearchFilter}
          onApply={handleApplySearchFilter}
          animateOnMount
        />
      ) : null}

      {isSearchOpen && !hasMapError ? (
        <SearchOverlay
          initialQuery={searchDraft}
          searchCoordinates={searchCoordinates}
          recentEntries={searchHistoryEntries}
          onClose={handleCloseSearch}
          onSelect={handleSelectSearch}
          onSelectAutocomplete={handleSelectSearchAutocomplete}
          onSelectHistory={handleSelectSearchHistory}
          onRemoveRecent={removeSearchHistory}
          onClearRecent={clearSearchHistory}
        />
      ) : null}

      <Popup
        isOpen={shareCopied}
        onOpenChange={(isOpen) => {
          if (!isOpen) setShareCopied(false);
        }}
        titleText={m.locker_detail_share_copied()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: () => setShareCopied(false),
        }}
      />
      <DesktopSettingsModalHost />
    </main>
  );
}

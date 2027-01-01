import {
  type LockerDetailSnap,
  parseOpenLockerDeepLinkSearch,
} from "#/features/search/lib/open-locker-deep-link";
import {
  type DesktopSettingsSection,
  parseDetailId,
  readDesktopSettingsSectionParam,
} from "#/features/settings/desktop/model/desktop-settings-section";
import {
  readSearchPlaceIdParam,
  readSearchQueryParam,
} from "./search-url-state";

/**
 * 지도 화면들이 공유하는 검색 파라미터. validateSearch 가 이 모양으로 정규화한다.
 *
 * 무엇을 보고 있는지(장소·보관함)는 자식 라우트의 경로가 정한다. 여기 남는 것은
 * 경로가 아닌 상태다. 검색어, 상세 아래 깔린 장소, 앱 안 딥링크의 일회용 값이다.
 */
export interface MapScreenSearchParams {
  openLockerId?: number;
  detailSnap?: LockerDetailSnap;
  focusLat?: number;
  focusLng?: number;
  q?: string;
  /** 상세 아래 깔린 장소 목록. 장소 목록 화면 자체는 `/places/<id>` 경로다. */
  place?: number;
  /** 데스크톱 설정 모달의 하위 페이지. 있으면 지도 위에 설정 모달을 띄운다. */
  settings?: DesktopSettingsSection;
  /** 설정 모달에서 연 공지 상세 번호. `settings=notices` 와 함께일 때만 읽는다. */
  notice?: number;
  /** 설정 모달에서 연 제보 상세 번호. `settings=reports` 와 함께일 때만 읽는다. */
  report?: number;
}

/**
 * 지도 화면의 검색 파라미터를 검증한다.
 *
 * 상세의 펼침(`detailSnap`)과 좌표(`focusLat/Lng`)는 앱 안 딥링크(`openLockerId`)가
 * 없어도 읽는다. 구 딥링크는 서버가 `/lockers/164?detailSnap=full&…` 로 옮기므로,
 * 딥링크 파서처럼 `openLockerId` 가 있을 때만 읽으면 옵션이 버려진다.
 *
 * 버린 값도 키를 `undefined` 로 남긴다. 라우터는 검증 전 값 위에 이 결과를 덮어쓰므로,
 * 키를 빼면 거른 값이 그대로 화면까지 간다.
 */
export const validateMapScreenSearch = (
  search: Record<string, unknown> | undefined,
): MapScreenSearchParams => {
  const safeSearch = search || {};
  // 옵션 검증만 빌려 쓴다. 보관함 번호는 아래에서 따로 읽는다.
  const { detailSnap, focusLat, focusLng } = parseOpenLockerDeepLinkSearch({
    ...safeSearch,
    openLockerId: 1,
  });
  const { openLockerId } = parseOpenLockerDeepLinkSearch(safeSearch);
  const settings = readDesktopSettingsSectionParam(safeSearch.settings);
  const notice =
    settings === "notices"
      ? (parseDetailId(safeSearch.notice) ?? undefined)
      : undefined;
  const report =
    settings === "reports"
      ? (parseDetailId(safeSearch.report) ?? undefined)
      : undefined;

  return {
    openLockerId,
    detailSnap,
    focusLat,
    focusLng,
    q: readSearchQueryParam(safeSearch.q),
    place: readSearchPlaceIdParam(safeSearch.place),
    settings,
    notice,
    report,
  };
};

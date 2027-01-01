import type { MapCoordinates } from "#/entities/map/model/current-location";

export const MY_LIST_LOCATION_STALE_TIME_MS = 10 * 60 * 1000;
export const MY_HISTORY_LIST_STALE_TIME_MS = 5 * 60 * 1000;
/**
 * 목록을 떠난 뒤에도 캐시를 남겨 두는 시간.
 *
 * 데스크톱 제보 상세는 목록 자리에 펼쳐져 목록이 화면에서 빠진다. 기본값(5분)이면 상세를
 * 오래 본 뒤 돌아올 때 첫 쪽부터 다시 불러와 보던 자리를 잃는다. 목록 키에 위치가 들어
 * 있어 위치도 같은 시간만큼 남긴다.
 */
export const MY_REPORT_LIST_GC_TIME_MS = 30 * 60 * 1000;
const MY_LIST_COORDINATE_PRECISION = 4;

const normalizeMyListCoordinate = (coordinate: number) =>
  Number(coordinate.toFixed(MY_LIST_COORDINATE_PRECISION));

export const normalizeMyListLocation = ({
  lat,
  lng,
}: MapCoordinates): MapCoordinates => ({
  lat: normalizeMyListCoordinate(lat),
  lng: normalizeMyListCoordinate(lng),
});

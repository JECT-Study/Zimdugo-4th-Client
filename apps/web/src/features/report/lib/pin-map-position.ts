import type { MapCoordinates } from "#/entities/map";

type PickerMap = Pick<
  naver.maps.Map,
  "getCenter" | "getProjection" | "panTo" | "setCenter"
>;

/**
 * 핀은 가려지지 않은 지도의 가운데에 선다. 왼쪽이 `leftInsetPx` 만큼 가려지면 그 자리는
 * 지도 중심보다 절반만큼 오른쪽이다.
 *
 * 핀이 가리키는 좌표가 그대로 제보에 실리므로 폭 비율로 어림하지 않고 투영으로 잰다.
 * 투영의 원점이 어디든 상관없도록 늘 어떤 좌표에서 얼마나 떨어졌는지로만 계산한다.
 *
 * 투영에는 반드시 LatLng 인스턴스를 넘긴다. 타입은 리터럴도 받지만 SDK 는 `{ lat, lng }` 를
 * 받으면 오류 없이 엉뚱한 자리를 돌려줘, 지도가 북극으로 튀고 그 좌표가 제출된다.
 */
const shiftCoordinates = (
  map: PickerMap,
  coordinates: MapCoordinates,
  shiftX: number,
): MapCoordinates => {
  if (shiftX === 0) return coordinates;

  const projection = map.getProjection();
  const offset = projection.fromCoordToOffset(
    new window.naver.maps.LatLng(coordinates.lat, coordinates.lng),
  );
  const shifted = projection.fromOffsetToCoord(
    new window.naver.maps.Point(offset.x + shiftX, offset.y),
  );

  return { lat: shifted.lat(), lng: shifted.lng() };
};

/** 지금 핀이 가리키는 좌표. */
export const getPinCoordinates = (
  map: PickerMap,
  leftInsetPx: number,
): MapCoordinates => {
  const center = map.getCenter();

  return shiftCoordinates(
    map,
    { lat: center.lat(), lng: center.lng() },
    leftInsetPx / 2,
  );
};

/** 좌표가 핀 아래에 오도록 지도를 옮긴다. */
export const moveMapUnderPin = (
  map: PickerMap,
  coordinates: MapCoordinates,
  leftInsetPx: number,
  { isAnimated = true }: { isAnimated?: boolean } = {},
) => {
  const { lat, lng } = shiftCoordinates(map, coordinates, -leftInsetPx / 2);
  const center = new window.naver.maps.LatLng(lat, lng);

  if (isAnimated) {
    map.panTo(center);
    return;
  }

  map.setCenter(center);
};

/** 약 0.1m. 투영을 오가며 생기는 오차를 다른 위치로 보지 않는다. */
const SAME_POSITION_TOLERANCE = 0.000001;

export const isSamePosition = (
  a: MapCoordinates | null | undefined,
  b: MapCoordinates | null | undefined,
) =>
  a != null &&
  b != null &&
  Math.abs(a.lat - b.lat) < SAME_POSITION_TOLERANCE &&
  Math.abs(a.lng - b.lng) < SAME_POSITION_TOLERANCE;

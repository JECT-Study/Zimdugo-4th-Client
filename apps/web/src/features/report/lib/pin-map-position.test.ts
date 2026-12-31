import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getPinCoordinates,
  isSamePosition,
  moveMapUnderPin,
} from "./pin-map-position";

const PX_PER_DEGREE = 1000;
/** 투영 원점이 좌표 0 이 아니어도 결과가 같아야 한다. */
const ORIGIN_PX = 777;
const toLatLng = (lat: number, lng: number) => ({
  lat: () => lat,
  lng: () => lng,
});
type StubLatLng = ReturnType<typeof toLatLng>;

const createMap = () => {
  let center = toLatLng(37, 127);
  const move = (next: StubLatLng) => {
    center = next;
  };

  return {
    getCenter: () => center,
    getProjection: () => ({
      fromCoordToOffset: (coord: StubLatLng) => ({
        // SDK 처럼 LatLng 인스턴스만 받는다. 리터럴을 넘기면 여기서 터진다.
        x: coord.lng() * PX_PER_DEGREE + ORIGIN_PX,
        y: -coord.lat() * PX_PER_DEGREE,
      }),
      fromOffsetToCoord: ({ x, y }: { x: number; y: number }) =>
        toLatLng(-y / PX_PER_DEGREE, (x - ORIGIN_PX) / PX_PER_DEGREE),
    }),
    panTo: vi.fn(move),
    setCenter: vi.fn(move),
  };
};

const asMap = (map: ReturnType<typeof createMap>) =>
  map as unknown as naver.maps.Map;

describe("pin-map-position", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {
      naver: {
        maps: {
          LatLng: class {
            constructor(
              private latitude: number,
              private longitude: number,
            ) {}
            lat = () => this.latitude;
            lng = () => this.longitude;
          },
          Point: class {
            constructor(
              public x: number,
              public y: number,
            ) {}
          },
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("가린 것이 없으면 핀은 지도 중심을 가리킨다", () => {
    expect(getPinCoordinates(asMap(createMap()), 0)).toEqual({
      lat: 37,
      lng: 127,
    });
  });

  it("왼쪽이 가려지면 핀은 가린 폭의 절반만큼 오른쪽을 가리킨다", () => {
    const pin = getPinCoordinates(asMap(createMap()), 400);

    expect(pin.lat).toBeCloseTo(37);
    expect(pin.lng).toBeCloseTo(127.2);
  });

  it("옮긴 좌표를 핀에서 다시 읽으면 같은 위치다", () => {
    const map = createMap();
    const target = { lat: 37.4979, lng: 127.0276 };

    moveMapUnderPin(asMap(map), target, 416, { isAnimated: false });

    expect(map.panTo).not.toHaveBeenCalled();
    expect(isSamePosition(getPinCoordinates(asMap(map), 416), target)).toBe(
      true,
    );
  });

  it("위치가 없거나 떨어져 있으면 같은 위치로 보지 않는다", () => {
    const target = { lat: 37.4979, lng: 127.0276 };

    expect(isSamePosition(null, target)).toBe(false);
    expect(isSamePosition({ ...target, lng: 127.0277 }, target)).toBe(false);
  });
});

import { m } from "@repo/i18n";
import { useEffect, useRef, useState } from "react";

import {
  getMapContainerSize,
  hasUsableMapContainerSize,
  type MapContainerSize,
  waitForUsableMapContainerSize,
} from "../model/map-container-layout";
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from "../model/map-viewport-bootstrap";
import { useNaverMapSdk } from "../model/NaverMapProvider";
import { disableWebglSupport } from "../model/webgl-support";
import { MapError } from "./MapError";
import { MapSkeleton } from "./map-skeleton/MapSkeleton";
import { canvas, root } from "./NaverMapCanvas.css";

const MAP_AUTH_ERROR_SIGNATURES = [
  "VITE_NAVER_MAP_CLIENT_ID",
  "Naver Maps authentication failed",
  "Naver Maps authentication request timed out",
  "Naver Maps SDK did not expose window.naver.maps",
  "Failed to load Naver Maps SDK",
];

const MAP_BOOTSTRAP_TIMEOUT_MS = 3_000;

/**
 * 컨텍스트를 잃은 GL 지도는 SDK 안에서 destroy 도중 예외를 던진다. 래스터로
 * 다시 만들려고 부수는 참이라, 그대로 흘리면 에러 경계가 화면 전체를 대신
 * 그린다. 부수는 데 실패해도 새 지도는 만들 수 있으므로 참조만 놓아 준다.
 */
const destroyMapSafely = (map: naver.maps.Map, container: HTMLElement) => {
  try {
    map.destroy();
  } catch {
    // 부수다 만 지도의 DOM 이 컨테이너에 남는다. 그대로 두면 다음 지도가 그
    // 위에 겹쳐 네이버 로고와 축척이 두 벌로 보인다.
    container.replaceChildren();
  }
};

const getMapErrorMessage = (message?: string) => {
  if (!message) return m.map_error_default_message();

  const isAuthOrSdkError = MAP_AUTH_ERROR_SIGNATURES.some((signature) =>
    message.includes(signature),
  );

  return isAuthOrSdkError ? m.map_error_default_message() : message;
};

interface MapCanvasCoordinates {
  lat: number;
  lng: number;
}

export interface NaverMapCanvasProps {
  onLoad?: (map: naver.maps.Map | null) => void;
  onWillDestroy?: (map: naver.maps.Map) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  onErrorChange?: (hasError: boolean) => void;
  onMapPress?: () => void;
  initialCenter?: MapCanvasCoordinates | null;
  initialZoom?: number;
}

export function NaverMapCanvas({
  onLoad,
  onWillDestroy,
  onLoadingChange,
  onErrorChange,
  onMapPress,
  initialCenter = null,
  initialZoom = DEFAULT_MAP_ZOOM,
}: NaverMapCanvasProps) {
  const rootRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<naver.maps.Map | null>(null);
  const { status, isReady, maps, error, reload, styleOptions } =
    useNaverMapSdk();
  const [mapInitError, setMapInitError] = useState<string | null>(null);
  const [isMapBootstrapping, setIsMapBootstrapping] = useState(false);

  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;

  const onWillDestroyRef = useRef(onWillDestroy);
  onWillDestroyRef.current = onWillDestroy;

  const onLoadingChangeRef = useRef(onLoadingChange);
  onLoadingChangeRef.current = onLoadingChange;

  const onErrorChangeRef = useRef(onErrorChange);
  onErrorChangeRef.current = onErrorChange;

  const onMapPressRef = useRef(onMapPress);
  onMapPressRef.current = onMapPress;

  const initialCenterRef = useRef(initialCenter);
  initialCenterRef.current = initialCenter;

  const initialZoomRef = useRef(initialZoom);
  initialZoomRef.current = initialZoom;

  // 색 테마가 바뀌면 지도를 새로 만든다. 그때 보고 있던 위치를 잃지 않도록
  // 부수기 직전 카메라를 여기 담아 다음 생성의 시작점으로 쓴다.
  const lastViewportRef = useRef<{
    center: MapCanvasCoordinates;
    zoom: number;
  } | null>(null);

  const hasError = status === "error" || mapInitError !== null;
  const isSdkLoading = status === "idle" || status === "loading";
  const isLoading = isSdkLoading || isMapBootstrapping;
  const errorMessage = getMapErrorMessage(mapInitError ?? error?.message);

  const handleRetry = () => {
    setMapInitError(null);
    reload();
  };

  // 컨텍스트를 잃으면 GL 지도는 아무것도 그리지 않는다. 예외가 나지 않아
  // 지도는 ready 인 채로 화면만 비므로, 여기서 잡아 래스터로 되돌린다.
  //
  // 캔버스는 SDK 가 만들고 지도를 다시 만들 때마다 갈아끼운다. 이 이벤트는
  // 버블링하지 않아 부모까지 올라오지 않으므로, 컨테이너에서 캡처 단계로 받는다.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWebglContextLost = () => {
      disableWebglSupport();
    };

    container.addEventListener(
      "webglcontextlost",
      handleWebglContextLost,
      true,
    );

    return () => {
      container.removeEventListener(
        "webglcontextlost",
        handleWebglContextLost,
        true,
      );
    };
  }, []);

  useEffect(() => {
    if (!isReady || !maps || !containerRef.current || !rootRef.current) return;

    const container = containerRef.current;
    const rootElement = rootRef.current;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let refreshFrameId = 0;
    let bootstrapTimeoutId = 0;
    let bootstrapIdleListener: naver.maps.MapEventListener | null = null;
    let mapPressListener: naver.maps.MapEventListener | null = null;

    const finishBootstrapping = () => {
      if (cancelled) return;
      setIsMapBootstrapping(false);
    };

    // 지도 상자의 크기는 언제나 section 에서 받는다. 상자는 CSS 로 크기를
    // 갖지 않는다(NaverMapCanvas.css.ts 의 canvas 참고).
    const applyContainerSize = ({ width, height }: MapContainerSize) => {
      container.style.width = `${width}px`;
      container.style.height = `${height}px`;
    };

    const initMap = async () => {
      setMapInitError(null);
      setIsMapBootstrapping(true);

      let size = getMapContainerSize(rootElement);
      if (!hasUsableMapContainerSize(size)) {
        size = await waitForUsableMapContainerSize(rootElement);
      }
      if (cancelled) return;

      applyContainerSize(size);

      try {
        const restoredViewport = lastViewportRef.current;
        const bootstrapCenter =
          restoredViewport?.center ??
          initialCenterRef.current ??
          DEFAULT_MAP_CENTER;
        const map = new maps.Map(container, {
          center: new maps.LatLng(bootstrapCenter.lat, bootstrapCenter.lng),
          zoom: restoredViewport?.zoom ?? initialZoomRef.current,
          zoomControl: false,
          // 오른쪽 아래에는 네이버 로고만 남기고 축척은 왼쪽 아래로 뗀다.
          scaleControl: true,
          scaleControlOptions: { position: maps.Position.BOTTOM_LEFT },
          mapDataControl: false,
          // 지도 디자인툴 스타일(gl, customStyleId, background). 스타일 ID 가
          // 없으면 비어 있어 기본 스타일로 뜬다.
          ...styleOptions,
        });

        if (cancelled) {
          destroyMapSafely(map, container);
          return;
        }

        map.setSize(new maps.Size(size.width, size.height));
        mapRef.current = map;
        onLoadRef.current?.(map);
        mapPressListener = maps.Event.addListener(map, "click", () => {
          onMapPressRef.current?.();
        });

        bootstrapIdleListener = maps.Event.addListener(map, "idle", () => {
          if (bootstrapIdleListener) {
            maps.Event.removeListener(bootstrapIdleListener);
            bootstrapIdleListener = null;
          }
          window.clearTimeout(bootstrapTimeoutId);
          finishBootstrapping();
        });
        bootstrapTimeoutId = window.setTimeout(() => {
          if (bootstrapIdleListener) {
            maps.Event.removeListener(bootstrapIdleListener);
            bootstrapIdleListener = null;
          }
          finishBootstrapping();
        }, MAP_BOOTSTRAP_TIMEOUT_MS);

        refreshFrameId = requestAnimationFrame(() => {
          if (cancelled || mapRef.current !== map) return;
          map.refresh();
        });

        // 지도 상자가 아니라 바깥 section 을 본다. iOS 는 회전할 때 뷰포트를
        // 여러 번 바꾸는데(PWA 는 화면 전체 높이로 한 번 커졌다 줄어든다), 그 사이
        // SDK 가 붙은 상자만 퍼센트 크기를 다시 계산받지 못하고 이전 크기에
        // 남았다. 상자를 보던 관찰자는 깨어나지 않았고 지도는 이전 방향 크기로
        // 잘렸다. section 은 매번 제 크기로 돌아오므로 그 값을 상자와 지도에 준다.
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries.at(-1);
          if (!entry || !mapRef.current) return;

          const { width, height } = entry.contentRect;
          applyContainerSize({ width, height });
          mapRef.current.setSize(new maps.Size(width, height));
        });
        resizeObserver.observe(rootElement);
      } catch (nextError) {
        if (cancelled) return;
        window.clearTimeout(bootstrapTimeoutId);
        if (bootstrapIdleListener) {
          maps.Event.removeListener(bootstrapIdleListener);
          bootstrapIdleListener = null;
        }
        if (mapPressListener) {
          maps.Event.removeListener(mapPressListener);
          mapPressListener = null;
        }
        setIsMapBootstrapping(false);
        onLoadRef.current?.(null);
        setMapInitError(
          nextError instanceof Error
            ? nextError.message
            : m.map_error_initialization_message(),
        );
      }
    };

    void initMap();

    return () => {
      cancelled = true;
      cancelAnimationFrame(refreshFrameId);
      window.clearTimeout(bootstrapTimeoutId);
      if (bootstrapIdleListener) {
        maps.Event.removeListener(bootstrapIdleListener);
      }
      if (mapPressListener) {
        maps.Event.removeListener(mapPressListener);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      // 다음 지도는 CSS 크기에서 다시 시작한다. 박아 둔 px 가 남으면 그사이
      // 바뀐 레이아웃을 모른 채 예전 크기로 만들어진다.
      container.style.width = "";
      container.style.height = "";
      if (mapRef.current) {
        const center = mapRef.current.getCenter();
        lastViewportRef.current = {
          center: { lat: center.lat(), lng: center.lng() },
          zoom: mapRef.current.getZoom(),
        };
        onWillDestroyRef.current?.(mapRef.current);
        destroyMapSafely(mapRef.current, container);
        mapRef.current = null;
        onLoadRef.current?.(null);
      }
      setIsMapBootstrapping(false);
    };
    // 커스텀 스타일은 만들어진 지도에 다시 붙이는 공개 API 가 없다. 테마가
    // 바뀌면 지도를 새로 만든다.
  }, [isReady, maps, styleOptions]);

  useEffect(() => {
    onLoadingChangeRef.current?.(isLoading);
  }, [isLoading]);

  useEffect(() => {
    onErrorChangeRef.current?.(hasError);
  }, [hasError]);

  return (
    <section
      ref={rootRef}
      className={root}
      aria-label={m.map_area_aria()}
      // 지도 SDK 가 붙고 부트스트랩까지 끝났는지. E2E 가 컨트롤과 무관한
      // 신호로 준비 완료를 기다리는 데 쓴다. 컨트롤 자체를 신호로 삼으면
      // "아직 안 떴을 뿐인 상태" 와 "잘못 숨겨진 상태" 를 구분하지 못한다.
      data-map-state={hasError ? "error" : isLoading ? "loading" : "ready"}
    >
      <div ref={containerRef} className={canvas} />

      {isLoading && !hasError ? <MapSkeleton /> : null}

      {hasError ? (
        <MapError
          alertLabel={m.map_error_alert_aria()}
          description={m.map_error_description()}
          message={errorMessage}
          onRetry={handleRetry}
          retryAriaLabel={m.map_error_retry_aria()}
          retryLabel={m.map_error_retry()}
          title={m.map_error_title()}
        />
      ) : null}
    </section>
  );
}

import { languageTag, m } from "@repo/i18n";
import {
  IconChevronLeft13,
  IconCircleboxCrosshair48,
  IconNavigationPin40,
} from "@repo/ui/assets/icons";
import { Button } from "@repo/ui/components/button";
import { Popup } from "@repo/ui/components/popup";
import { layoutScale } from "@repo/ui/tokens/layout/layout.css";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMapColorScheme } from "#/entities/map";
import { normalizeNaverMapLanguage } from "#/entities/map/model/naver-map-language";
import {
  canReuseNaverMapScript,
  getNaverMapScriptSrc,
  waitForNaverMapSdkReady,
} from "#/entities/map/model/naver-map-script";
import {
  getNaverMapStyleOptions,
  withNaverMapStyleSubmodules,
} from "#/entities/map/model/naver-map-style";
import { MapLoadingOverlay } from "#/entities/map/ui/map-skeleton/MapLoadingOverlay";
import {
  getPinCoordinates,
  isSamePosition,
  moveMapUnderPin,
} from "#/features/report/lib/pin-map-position";
import { useLocationPermissionPopup } from "#/shared/hooks/useLocationPermissionPopup";
import {
  addressInfo,
  addressLabel,
  addressText,
  backButton,
  backIcon,
  bottomPanel,
  centerPin,
  centerPinContainer,
  confirmButton,
  loadingArea,
  loadingCover,
  lockedBadge,
  map,
  mapWrapper,
  myLocationButton,
  overlayContainer,
  panelActions,
  pinGuide,
  resetButton,
} from "./LocationPickerOverlay.css.ts";

export interface LocationPickerOverlayProps {
  onClose: () => void;
  onSelect: (address: string, coords: { lat: number; lng: number }) => void;
  initialCoords?: { lat: number; lng: number } | null;
  /**
   * 데스크톱에서 작성 패널 뒤에 늘 깔아 두는지. 닫기가 없고, 핀은 패널을 뺀 지도의
   * 가운데에 선다.
   */
  isEmbedded?: boolean;
  /** 정한 위치에 지도를 고정할지. 끌기·확대·내 위치·확인을 모두 막는다. */
  isLocked?: boolean;
  /** 넘기면 확인 버튼 옆에 초기화 버튼을 둔다. */
  onReset?: () => void;
  /** 값이 바뀔 때마다 안내를 다시 보이고 확인 패널로 포커스를 옮긴다. */
  focusRequestCount?: number;
}

/** 데스크톱에서 작성 패널이 가리는 지도의 왼쪽 폭. */
const DESKTOP_LEFT_INSET_PX =
  Number.parseInt(layoutScale.desktopInset, 10) +
  Number.parseInt(layoutScale.desktopPanelWidth, 10);

/** 위치를 정하지 않은 채 지도가 이만큼 멈춰 있으면 안내를 다시 보인다. */
const GUIDE_REMINDER_MS = 10_000;

const DEFAULT_COORDS = { lat: 37.4979, lng: 127.0276 }; // 강남역 정중앙
const PICKER_MAP_ZOOM = 17;
/** 위치 선택기는 지도 자체 컨트롤을 쓰지 않는다. 생성 경로 두 곳이 공유한다. */
const PICKER_MAP_CONTROL_OPTIONS = {
  logoControl: false,
  mapDataControl: false,
  scaleControl: false,
  zoomControl: false,
} as const;
const NAVER_MAP_CLIENT_ID = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;

const loadNaverMapsScript = async () => {
  if (typeof window === "undefined") return;
  if (!NAVER_MAP_CLIENT_ID) {
    throw new Error("VITE_NAVER_MAP_CLIENT_ID is required.");
  }
  // 지도 디자인툴 스타일은 gl 서브모듈에서만 그려진다. 스타일 ID 자체는
  // 스크립트가 아니라 지도를 만들 때 MapOptions 로 넘긴다.
  const scriptSrc = getNaverMapScriptSrc({
    clientId: NAVER_MAP_CLIENT_ID,
    language: normalizeNaverMapLanguage(languageTag()),
    submodules: withNaverMapStyleSubmodules(["geocoder"]),
  });
  const activeScript = document.querySelector<HTMLScriptElement>(
    'script[src*="maps.js"]',
  );

  // 필요한 서브모듈을 다 갖춘 스크립트일 때만 재사용한다. 아무 maps.js 나
  // 받아들이면 gl 없이 실린 SDK 를 그대로 써서 customStyleId 가 조용히 무시된다.
  if (activeScript && canReuseNaverMapScript(activeScript.src, scriptSrc)) {
    // 아직 내려받는 중일 수 있다. 그때 새로 붙이면 같은 SDK 를 두 번 받아
    // 초기화가 서로 겹친다. 이미 붙은 것의 결과를 기다린다.
    if (!window.naver?.maps) {
      await new Promise<void>((resolve, reject) => {
        activeScript.addEventListener("load", () => resolve(), { once: true });
        activeScript.addEventListener(
          "error",
          () => reject(new Error("Naver Maps SDK Load Failed")),
          { once: true },
        );
      });
    }

    await waitForNaverMapSdkReady();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptSrc;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // 실패한 요소를 남겨 두면 다음 호출이 같은 src 로 그것을 재사용한다.
      // error 는 이미 떨어진 뒤라 새 리스너에는 영영 오지 않고, 기다리던
      // 약속이 끝나지 않아 지도가 로딩 상태로 굳는다.
      script.remove();
      reject(new Error("Naver Maps SDK Load Failed"));
    };
    document.head.appendChild(script);
  });

  // 서브모듈(geocoder, gl)은 onload 뒤에 실린다.
  await waitForNaverMapSdkReady();
};

type GeocodeOptions = {
  retry?: number;
  onSettled?: () => void;
};

export function LocationPickerOverlay({
  onClose,
  onSelect,
  initialCoords,
  isEmbedded = false,
  isLocked = false,
  onReset,
  focusRequestCount = 0,
}: LocationPickerOverlayProps) {
  const { colorScheme } = useMapColorScheme();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<naver.maps.Map | null>(null);
  const bottomPanelRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const handledFocusRequestRef = useRef(0);
  /** 로딩 중에 포커스 요청을 받았을 때 포커스가 있던 곳. */
  const deferredFocusOriginRef = useRef<Element | null>(null);
  const isLockedRef = useRef(isLocked);
  isLockedRef.current = isLocked;
  const [isGuideVisible, setIsGuideVisible] = useState(false);
  const hasSelectedLocation = initialCoords != null;
  const leftInsetPx = isEmbedded ? DESKTOP_LEFT_INSET_PX : 0;
  // 지도 이벤트와 위치 콜백은 등록 시점의 값을 붙잡으므로 ref 로 읽는다.
  const leftInsetRef = useRef(leftInsetPx);
  leftInsetRef.current = leftInsetPx;
  const appliedLeftInsetRef = useRef(leftInsetPx);
  const geocodeRetryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  /** 마지막으로 보낸 주소 요청. 늦게 온 이전 응답이 지금 핀의 주소를 덮지 않게 한다. */
  const latestGeocodeIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const colorSchemeRef = useRef(colorScheme);
  colorSchemeRef.current = colorScheme;
  /** 지금 지도에 실제로 적용된 테마. 다시 만들 필요가 있는지 가른다. */
  const appliedColorSchemeRef = useRef(colorScheme);
  const hasCompletedInitialSetupRef = useRef(false);

  const [isSdkLoaded, setIsSdkLoaded] = useState(false);
  const [isInitialSetupComplete, setIsInitialSetupComplete] = useState(false);

  const [currentAddress, setCurrentAddress] = useState<string>(
    m.report_location_select_placeholder(),
  );
  const [currentCoords, setCurrentCoords] = useState<{
    lat: number;
    lng: number;
  }>(initialCoords ?? DEFAULT_COORDS);

  const [isMapMoving, setIsMapMoving] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const {
    isOpen: isLocationPopupOpen,
    openPopup,
    closePopup,
  } = useLocationPermissionPopup();
  const [isCentered, setIsCentered] = useState(false);
  const [locationRequestStatus, setLocationRequestStatus] = useState<
    "idle" | "pending"
  >("idle");
  const [isLocationErrorPopupOpen, setIsLocationErrorPopupOpen] =
    useState(false);
  const [locationPermission, setLocationPermission] = useState<
    "prompt" | "granted" | "denied"
  >("prompt");

  const isMapInteractive = isSdkLoaded && isInitialSetupComplete;
  // 테마 때문에 지도를 다시 만들 때 조작 가능 상태를 그대로 물려주려고 든다.
  // 값 변화가 재생성을 부르면 안 되므로 의존성이 아니라 ref 로 읽는다.
  const isMapInteractiveRef = useRef(isMapInteractive);
  isMapInteractiveRef.current = isMapInteractive;
  const isLocatingMyPosition = locationRequestStatus === "pending";
  // 지도가 준비되지 않았거나 현재 위치를 찾는 동안은 핀과 카드가 가리킬 곳이 없다.
  const isLoading = !isMapInteractive || isLocatingMyPosition;

  const completeInitialSetup = useCallback(() => {
    if (hasCompletedInitialSetupRef.current) return;
    hasCompletedInitialSetupRef.current = true;
    setIsInitialSetupComplete(true);
  }, []);

  // 위치 권한 실시간 감지
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !navigator.permissions ||
      !navigator.permissions.query
    )
      return;

    let permissionStatus: PermissionStatus | null = null;

    const handlePermissionChange = () => {
      if (permissionStatus) {
        const state = permissionStatus.state;
        if (state === "granted" || state === "denied" || state === "prompt") {
          setLocationPermission(state);
        }
        if (state === "denied") {
          setIsCentered(false);
        }
      }
    };

    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        permissionStatus = status;
        const state = status.state;
        if (state === "granted" || state === "denied" || state === "prompt") {
          setLocationPermission(state);
        }
        status.addEventListener("change", handlePermissionChange);
      })
      .catch((err) => {
        console.warn("Permissions API not supported for geolocation:", err);
      });

    return () => {
      if (permissionStatus) {
        permissionStatus.removeEventListener("change", handlePermissionChange);
      }
    };
  }, []);

  // SDK 로드
  useEffect(() => {
    loadNaverMapsScript()
      .then(() => {
        setIsSdkLoaded(true);
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (geocodeRetryTimeoutRef.current) {
        clearTimeout(geocodeRetryTimeoutRef.current);
      }
    };
  }, []);

  const updateAddressFromCoords = useCallback(
    (lat: number, lng: number, options?: GeocodeOptions) => {
      const retry = options?.retry ?? 0;
      const onSettled = options?.onSettled;

      if (!window.naver?.maps?.Service) {
        if (retry >= 20) {
          onSettled?.();
          return;
        }
        if (geocodeRetryTimeoutRef.current) {
          clearTimeout(geocodeRetryTimeoutRef.current);
        }
        geocodeRetryTimeoutRef.current = setTimeout(
          () =>
            updateAddressFromCoords(lat, lng, {
              retry: retry + 1,
              onSettled,
            }),
          100,
        );
        return;
      }

      latestGeocodeIdRef.current += 1;
      const geocodeId = latestGeocodeIdRef.current;
      setIsGeocoding(true);
      window.naver.maps.Service.reverseGeocode(
        {
          coords: new window.naver.maps.LatLng(lat, lng),
          orders: [
            window.naver.maps.Service.OrderType.ROAD_ADDR,
            window.naver.maps.Service.OrderType.ADDR,
          ].join(","),
        },
        (
          status: naver.maps.Service.Status,
          response: naver.maps.Service.ReverseGeocodeResponse,
        ) => {
          if (!isMountedRef.current) return;
          if (geocodeId !== latestGeocodeIdRef.current) {
            onSettled?.();
            return;
          }
          setIsGeocoding(false);

          if (status === window.naver.maps.Service.Status.OK) {
            const result = response.v2.results[0];
            if (result) {
              const region = result.region;
              const land = result.land;

              const area1 = region?.area1?.name || "";
              const area2 = region?.area2?.name || "";
              const area3 = region?.area3?.name || "";
              const landName = land?.name || "";
              const number1 = land?.number1 || "";
              const number2 = land?.number2 ? `-${land.number2}` : "";

              const addr = `${area1} ${area2} ${area3} ${landName} ${number1}${number2}`;
              setCurrentAddress(addr.trim().replace(/\s+/g, " "));
            }
          }

          onSettled?.();
        },
      );
    },
    [],
  );

  const movePinTo = useCallback((coords: { lat: number; lng: number }) => {
    const map = mapInstanceRef.current;
    // 늦게 도착한 현재 위치가 이미 정한 위치를 밀어내지 않게 한다.
    if (map && !isLockedRef.current) {
      moveMapUnderPin(map, coords, leftInsetRef.current);
    }
  }, []);

  const attachMapListeners = useCallback(
    (map: naver.maps.Map) => {
      window.naver.maps.Event.addListener(map, "dragstart", () => {
        setIsMapMoving(true);
        setIsCentered(false);
        setIsGuideVisible(false);
      });

      // 핀이 지도 중심에 있지 않거나 커서 쪽으로 확대하면 줌만으로도 핀 좌표가 바뀐다.
      // 멈출 때까지(idle) 확인을 막지 않으면 조작 전 좌표가 제출된다.
      window.naver.maps.Event.addListener(map, "zoomstart", () => {
        setIsMapMoving(true);
        setIsGuideVisible(false);
      });

      window.naver.maps.Event.addListener(map, "idle", () => {
        const { lat, lng } = getPinCoordinates(map, leftInsetRef.current);
        setCurrentCoords({ lat, lng });
        setIsMapMoving(false);
        updateAddressFromCoords(lat, lng);
      });
    },
    [updateAddressFromCoords],
  );

  // 지도 초기화 및 초기 위치·주소 설정
  useEffect(() => {
    if (!isSdkLoaded || !mapRef.current || mapInstanceRef.current) return;

    const startCoords = initialCoords ?? DEFAULT_COORDS;

    // 첫 렌더는 SSR 기본값(라이트)이고 저장값·기기 설정은 마운트 뒤에 들어온다.
    // 지도를 만드는 시점의 값을 쓰고, 그 값을 적용 상태로 기록해야 한다. 첫 렌더
    // 값을 적용 상태로 두면 곧바로 "달라졌다" 고 판정해 방금 만든 지도를 부순다.
    const initialColorScheme = colorSchemeRef.current;
    const mapOptions = {
      center: new window.naver.maps.LatLng(startCoords.lat, startCoords.lng),
      zoom: PICKER_MAP_ZOOM,
      ...PICKER_MAP_CONTROL_OPTIONS,
      draggable: false,
      scrollWheel: false,
      pinchZoom: false,
      // 홈 지도와 같은 테마로 띄운다.
      ...getNaverMapStyleOptions(initialColorScheme),
    };

    const map = new window.naver.maps.Map(mapRef.current, mapOptions);
    mapInstanceRef.current = map;
    appliedColorSchemeRef.current = initialColorScheme;
    if (leftInsetRef.current > 0) {
      moveMapUnderPin(map, startCoords, leftInsetRef.current, {
        isAnimated: false,
      });
    }

    const finishInitialGeocode = (lat: number, lng: number) => {
      updateAddressFromCoords(lat, lng, {
        onSettled: completeInitialSetup,
      });
    };

    if (!initialCoords && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!isMountedRef.current) return;
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          // 테마가 바뀌면 지도를 다시 만들므로, 여기서 붙잡아 둔 map 은 이미
          // 부서졌을 수 있다. 그 경우 화면 중앙과 제출 좌표가 어긋난다.
          movePinTo({ lat, lng });
          setCurrentCoords({ lat, lng });
          setIsCentered(true);
          setLocationPermission("granted");
          finishInitialGeocode(lat, lng);
        },
        (error) => {
          if (!isMountedRef.current) return;
          finishInitialGeocode(startCoords.lat, startCoords.lng);
          if (error.code === error.PERMISSION_DENIED) {
            setLocationPermission("denied");
          }
        },
      );
    } else {
      finishInitialGeocode(startCoords.lat, startCoords.lng);
      if (initialCoords) setIsCentered(false);
    }

    attachMapListeners(map);
  }, [
    attachMapListeners,
    completeInitialSetup,
    initialCoords,
    isSdkLoaded,
    movePinTo,
    updateAddressFromCoords,
  ]);

  // 시스템 테마를 따라가는 중에 OS 설정이 바뀌면 색이 달라진다. 만들어진 지도에
  // 커스텀 스타일을 다시 붙이는 API 가 없어(홈 지도와 같은 이유) 보던 위치를
  // 유지한 채 다시 만든다.
  useEffect(() => {
    const map = mapInstanceRef.current;
    const container = mapRef.current;
    if (!map || !container) return;
    if (appliedColorSchemeRef.current === colorScheme) return;

    appliedColorSchemeRef.current = colorScheme;

    const center = map.getCenter();
    const zoom = map.getZoom();
    map.destroy();

    const isInteractive = isMapInteractiveRef.current;
    const nextMap = new window.naver.maps.Map(container, {
      center: new window.naver.maps.LatLng(center.lat(), center.lng()),
      zoom,
      ...PICKER_MAP_CONTROL_OPTIONS,
      draggable: isInteractive,
      scrollWheel: isInteractive,
      pinchZoom: isInteractive,
      ...getNaverMapStyleOptions(colorScheme),
    });

    mapInstanceRef.current = nextMap;
    attachMapListeners(nextMap);
  }, [attachMapListeners, colorScheme]);

  useEffect(() => {
    if (!isMapInteractive || !mapInstanceRef.current) return;

    mapInstanceRef.current.setOptions({
      draggable: true,
      scrollWheel: true,
      pinchZoom: true,
    });
  }, [isMapInteractive]);

  // 창 폭이 바뀌어 핀 자리가 옮겨지면, 핀이 가리키던 좌표를 새 자리로 데려온다.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (appliedLeftInsetRef.current === leftInsetPx) return;
    if (map) {
      const coords = getPinCoordinates(map, appliedLeftInsetRef.current);
      moveMapUnderPin(map, coords, leftInsetPx, { isAnimated: false });
    }
    appliedLeftInsetRef.current = leftInsetPx;
  }, [leftInsetPx]);

  // 로딩 중에는 확인 패널이 inert 라 포커스를 받지 못한다. 요청을 미뤘다가 한 번만 옮기고,
  // 그 사이 다른 칸으로 넘어갔으면 입력을 끊지 않도록 그대로 둔다.
  useEffect(() => {
    if (focusRequestCount === handledFocusRequestRef.current) return;
    if (isLoading) {
      deferredFocusOriginRef.current = document.activeElement;
      return;
    }

    const origin = deferredFocusOriginRef.current;
    handledFocusRequestRef.current = focusRequestCount;
    deferredFocusOriginRef.current = null;
    if (origin && origin !== document.activeElement) return;

    bottomPanelRef.current?.focus();
  }, [focusRequestCount, isLoading]);

  /*
   * 안내는 들어왔을 때와 주소 칸을 눌렀을 때(focusRequestCount) 보이고, 지도를 움직이거나
   * 위치를 정할 때까지 남는다. 시간으로 지우면 멈춰 있는 동안 깜빡이듯 되풀이된다.
   */
  // biome-ignore lint/correctness/useExhaustiveDependencies: focusRequestCount 는 다시 보이라는 신호로만 쓴다
  useEffect(() => {
    if (!isEmbedded || !isMapInteractive || isLockedRef.current) return;

    setIsGuideVisible(true);
  }, [isEmbedded, isMapInteractive, focusRequestCount]);

  useEffect(() => {
    if (isLocked) setIsGuideVisible(false);
  }, [isLocked]);

  // 위치를 정하지 않고 한자리에 머물면 다시 알린다. 지도를 옮길 때마다 새로 센다.
  // biome-ignore lint/correctness/useExhaustiveDependencies: currentCoords 는 자리가 바뀌었다는 신호로만 쓴다
  useEffect(() => {
    if (
      !isEmbedded ||
      !isMapInteractive ||
      isMapMoving ||
      isGuideVisible ||
      hasSelectedLocation
    ) {
      return;
    }

    const timeoutId = setTimeout(
      () => setIsGuideVisible(true),
      GUIDE_REMINDER_MS,
    );

    return () => clearTimeout(timeoutId);
  }, [
    currentCoords,
    hasSelectedLocation,
    isEmbedded,
    isGuideVisible,
    isMapInteractive,
    isMapMoving,
  ]);

  // 다시 고르다 되돌아오거나, 작성하던 값이 지도보다 늦게 복원되면 지도가 다른 곳을
  // 비춘 채 고정된다. 정한 위치로 맞춰 준다.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!isLocked || !isMapInteractive || !map || !initialCoords) return;
    if (
      isSamePosition(
        getPinCoordinates(map, leftInsetRef.current),
        initialCoords,
      )
    ) {
      return;
    }

    // 이 이동은 dragstart·zoomstart 를 내지 않는다. 멈추기(idle) 전에 다시 고르기를 열면
    // 이동 전 좌표가 확정되므로 여기서 직접 막는다.
    setIsMapMoving(true);
    moveMapUnderPin(map, initialCoords, leftInsetRef.current);
  }, [initialCoords, isLocked, isMapInteractive]);

  const handleMyLocation = () => {
    if (!isMapInteractive || !navigator.geolocation) return;

    setLocationRequestStatus("pending");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!isMountedRef.current) return;
        setLocationRequestStatus("idle");
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        movePinTo({ lat, lng });
        setIsCentered(true);
        setLocationPermission("granted");
      },
      (error) => {
        if (!isMountedRef.current) return;
        setLocationRequestStatus("idle");
        setIsCentered(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationPermission("denied");
          openPopup();
        } else {
          setIsLocationErrorPopupOpen(true);
        }
      },
    );
  };

  const handleConfirm = () => {
    onSelect(currentAddress, currentCoords);
    // 누른 버튼이 비활성으로 바뀌며 포커스가 문서 본문으로 떨어지지 않게 지도에 남긴다.
    if (isEmbedded) containerRef.current?.focus();
  };

  const handleReset = () => {
    onReset?.();
    containerRef.current?.focus();
  };

  const handleCloseOverlay = () => {
    onClose();
  };

  const getLoadingText = () => {
    if (!isSdkLoaded) {
      return { label: m.map_loading_aria(), message: m.map_loading_message() };
    }
    if (isLocatingMyPosition) {
      return {
        label: m.location_loading_aria(),
        message: m.location_loading_message(),
      };
    }
    return {
      label: m.report_location_loading(),
      message: m.report_location_loading(),
    };
  };

  const isAddressPending = !isMapInteractive || isMapMoving || isGeocoding;
  const isConfirmDisabled = isAddressPending || isLocked;

  return (
    <div ref={containerRef} className={overlayContainer} tabIndex={-1}>
      <div className={mapWrapper} data-locked={isLocked} inert={isLoading}>
        <div ref={mapRef} className={map} />

        <div className={centerPinContainer}>
          <AnimatePresence>
            {isGuideVisible && !isLocked && (
              <motion.span
                className={pinGuide}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {m.report_location_guide()}
              </motion.span>
            )}
          </AnimatePresence>
          {isLocked && isMapInteractive && (
            <span className={lockedBadge}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4.5 6V4.25a2.5 2.5 0 0 1 5 0V6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <rect
                  x="2.5"
                  y="6"
                  width="9"
                  height="6.5"
                  rx="1.5"
                  fill="currentColor"
                />
              </svg>
              {m.report_location_locked()}
            </span>
          )}
          <IconNavigationPin40
            className={[
              centerPin,
              !isMapMoving && isMapInteractive ? "bounce" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </div>

        <button
          type="button"
          className={myLocationButton}
          onClick={handleMyLocation}
          disabled={!isMapInteractive || isLocatingMyPosition || isLocked}
          aria-busy={isLocatingMyPosition}
          aria-label={m.home_my_location_aria()}
        >
          <IconCircleboxCrosshair48
            state={
              isCentered
                ? "active"
                : locationPermission === "denied"
                  ? "denied"
                  : "default"
            }
          />
        </button>
      </div>

      <div
        ref={bottomPanelRef}
        className={bottomPanel}
        tabIndex={-1}
        inert={isLoading}
      >
        <div className={addressInfo}>
          <span className={addressLabel}>
            {m.report_location_selected_label()}
          </span>
          <div className={addressText}>
            {isAddressPending ? m.report_location_loading() : currentAddress}
          </div>
        </div>
        <div className={panelActions}>
          {onReset && (
            <Button
              className={resetButton}
              variant="filled"
              intent="neutral"
              size="L"
              onPress={handleReset}
              isDisabled={!hasSelectedLocation}
            >
              {m.search_filter_reset()}
            </Button>
          )}
          <Button
            className={confirmButton}
            variant="filled"
            intent="primary"
            size="L"
            onPress={handleConfirm}
            isDisabled={isConfirmDisabled}
          >
            {isAddressPending
              ? m.report_location_confirming()
              : m.report_location_confirm_button()}
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className={loadingCover}>
          <MapLoadingOverlay {...getLoadingText()} className={loadingArea} />
        </div>
      )}

      {!isEmbedded && (
        <button
          type="button"
          className={backButton}
          onClick={handleCloseOverlay}
          aria-label={m.locker_detail_back_aria()}
        >
          <IconChevronLeft13 className={backIcon} />
        </button>
      )}

      <Popup
        isOpen={isLocationPopupOpen}
        onOpenChange={closePopup}
        titleText={m.report_location_permission_title()}
        helperText={m.report_location_permission_helper()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: closePopup,
        }}
      />

      <Popup
        isOpen={isLocationErrorPopupOpen}
        onOpenChange={setIsLocationErrorPopupOpen}
        titleText={m.report_location_error_title()}
        helperText={m.report_location_error_helper()}
        primaryAction={{
          label: m.common_confirm(),
          onPress: () => setIsLocationErrorPopupOpen(false),
        }}
      />
    </div>
  );
}

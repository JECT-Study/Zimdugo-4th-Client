import { useEffect } from "react";
import { create } from "zustand";
import {
  COLOR_SCHEME_STORAGE_KEY,
  DARK_SCHEME_QUERY,
} from "#/shared/lib/app-color-scheme";

import {
  DEFAULT_MAP_COLOR_SCHEME,
  type MapColorScheme,
} from "./naver-map-style";

export const MAP_COLOR_SCHEME_PREFERENCES = [
  "system",
  "light",
  "dark",
] as const;

export type MapColorSchemePreference =
  (typeof MAP_COLOR_SCHEME_PREFERENCES)[number];

/** 저장값이 없으면 기기 설정을 따른다. */
const DEFAULT_PREFERENCE: MapColorSchemePreference = "system";

const isPreference = (value: unknown): value is MapColorSchemePreference =>
  MAP_COLOR_SCHEME_PREFERENCES.includes(value as MapColorSchemePreference);

const readStoredPreference = (): MapColorSchemePreference | null => {
  try {
    const stored = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return isPreference(stored) ? stored : null;
  } catch {
    // 프라이빗 모드나 저장소 차단 환경에서는 접근 자체가 막힌다.
    return null;
  }
};

const savePreference = (preference: MapColorSchemePreference) => {
  try {
    window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, preference);
  } catch {
    // 저장에 실패해도 이번 세션 동안은 그대로 동작한다.
  }
};

const readSystemColorScheme = (): MapColorScheme =>
  window.matchMedia?.(DARK_SCHEME_QUERY).matches
    ? "dark"
    : DEFAULT_MAP_COLOR_SCHEME;

const resolveColorScheme = (
  preference: MapColorSchemePreference,
  systemColorScheme: MapColorScheme,
): MapColorScheme => (preference === "system" ? systemColorScheme : preference);

interface MapColorSchemeStore {
  preference: MapColorSchemePreference;
  systemColorScheme: MapColorScheme;
  isHydrated: boolean;
  setPreference: (preference: MapColorSchemePreference) => void;
  toggleColorScheme: () => void;
  hydrate: () => void;
  setSystemColorScheme: (systemColorScheme: MapColorScheme) => void;
  applyStoredPreference: (stored: string | null) => void;
}

/**
 * 서버에서는 저장값도 기기 설정도 알 수 없어 기본값으로 시작한다. 렌더 중에
 * 읽으면 서버와 결과가 달라지므로 마운트 뒤 hydrate 로 맞춘다.
 */
const useMapColorSchemeStore = create<MapColorSchemeStore>((set, get) => ({
  preference: DEFAULT_PREFERENCE,
  systemColorScheme: DEFAULT_MAP_COLOR_SCHEME,
  isHydrated: false,
  setPreference: (preference) => {
    savePreference(preference);
    set({ preference });
  },
  toggleColorScheme: () => {
    // 헤더 버튼은 지금 보이는 색의 반대로 넘기고, 넘어간 색을 그대로 고정한다.
    //
    // 기기 설정과 같아졌다고 "시스템 기본값" 으로 바꿔 적지 않는다. 라이트를
    // 눌렀는데 설정에는 시스템 기본값이 떠서 두 화면이 어긋나 보이고, 설정에서
    // 직접 고른 값도 지워진다. 기기 설정을 다시 따르는 것은 설정에서 고른다.
    const { preference, systemColorScheme, setPreference } = get();

    setPreference(
      resolveColorScheme(preference, systemColorScheme) === "dark"
        ? "light"
        : "dark",
    );
  },
  hydrate: () => {
    // 저장된 값이 없으면 지금 값을 지킨다. 저장이 막힌 환경에서 고른 색이
    // 화면을 옮길 때마다 기본값으로 돌아가지 않게 한다.
    set({
      preference: readStoredPreference() ?? get().preference,
      systemColorScheme: readSystemColorScheme(),
      isHydrated: true,
    });
  },
  setSystemColorScheme: (systemColorScheme) => set({ systemColorScheme }),
  // 다른 탭이 이미 저장한 값이라 화면에만 반영하고 다시 저장하지 않는다.
  applyStoredPreference: (stored) =>
    set({ preference: isPreference(stored) ? stored : DEFAULT_PREFERENCE }),
}));

/**
 * 기기 설정을 따라가는 중이면 그 변화도 즉시 반영한다.
 *
 * 구독은 시스템을 따르는지와 무관하게 걸어 둔다. "시스템 기본값" 으로 바꾸는
 * 순간 이미 값이 최신이어야 하기 때문이다.
 *
 * 다른 탭에서 고른 값도 storage 이벤트로 받는다. 이 이벤트는 값을 바꾼 탭
 * 자신에게는 오지 않는다.
 *
 * 구독을 걸 때마다 hydrate 로 현재 값을 다시 읽는다. 구독은 이후 변화만 받으므로,
 * 이 훅을 쓰는 화면을 모두 떠나 있는 동안 기기 테마나 저장값이 바뀌면 아무도 못
 * 듣는다. 돌아와서 읽지 않으면 다음 변경이 올 때까지 예전 색으로 남는다.
 */
const useMapColorSchemeSync = () => {
  const hydrate = useMapColorSchemeStore((state) => state.hydrate);
  const setSystemColorScheme = useMapColorSchemeStore(
    (state) => state.setSystemColorScheme,
  );
  const applyStoredPreference = useMapColorSchemeStore(
    (state) => state.applyStoredPreference,
  );

  useEffect(() => {
    hydrate();

    const query = window.matchMedia?.(DARK_SCHEME_QUERY);
    const handleSystemChange = (event: MediaQueryListEvent) => {
      setSystemColorScheme(event.matches ? "dark" : "light");
    };
    const handleStorage = (event: StorageEvent) => {
      // 저장소를 통째로 비우면 key 가 null 로 온다.
      if (event.key !== COLOR_SCHEME_STORAGE_KEY && event.key !== null) return;
      applyStoredPreference(event.newValue);
    };

    query?.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      query?.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [applyStoredPreference, hydrate, setSystemColorScheme]);
};

/** 지도에 실제로 적용할 색과 헤더 버튼용 전환. */
export const useMapColorScheme = () => {
  useMapColorSchemeSync();

  const preference = useMapColorSchemeStore((state) => state.preference);
  const systemColorScheme = useMapColorSchemeStore(
    (state) => state.systemColorScheme,
  );
  const toggleColorScheme = useMapColorSchemeStore(
    (state) => state.toggleColorScheme,
  );
  const isHydrated = useMapColorSchemeStore((state) => state.isHydrated);

  return {
    colorScheme: resolveColorScheme(preference, systemColorScheme),
    /**
     * 저장된 선호와 기기 설정을 읽었는지. 서버와 첫 렌더는 읽기 전이라 colorScheme 이
     * 임시값(light)이다. 이 값을 보여 줄지 정할 때 쓴다.
     */
    isColorSchemeResolved: isHydrated,
    toggleColorScheme,
  };
};

/** 설정 화면에서 세 가지 중 하나를 고를 때. */
export const useMapColorSchemePreference = () => {
  useMapColorSchemeSync();

  const preference = useMapColorSchemeStore((state) => state.preference);
  const setPreference = useMapColorSchemeStore((state) => state.setPreference);

  return { preference, setPreference };
};

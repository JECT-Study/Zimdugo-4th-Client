import { DARK_FIRST_PAINT_COLORS } from "@repo/ui/tokens/color/color.css";
import { COLOR_SCHEME_ATTRIBUTE } from "@repo/ui/tokens/color/color-scheme";

/**
 * 앱 화면 전체의 다크 테마를 html 속성으로 켜고 끈다.
 *
 * 다크 화면은 PR 여러 개로 나눠 main 에 들어오므로, 전 화면이 갖춰질 때까지 플래그 뒤에
 * 둔다. 플래그가 꺼져 있으면 테마를 다크로 골라도 지금처럼 지도만 어두워진다.
 *
 * 켜는 길은 두 가지다.
 * - 배포 단위: 빌드 환경 변수 `VITE_FEATURE_DARK_MODE=true`
 * - 개인 확인: 주소에 `?dark=1` 을 붙이면 이 브라우저에 기억된다. `?dark=0` 으로 끈다.
 *
 * 플래그는 다크를 쓸 수 있는지만 정한다. 실제로 어두워지는지는 테마 설정이 정한다.
 * 전 화면 공개 후 안정되면 플래그를 걷어 낸다.
 */
const DARK_MODE_STORAGE_KEY = "zimdugo:dark-mode";
const DARK_MODE_QUERY_PARAM = "dark";

/** 테마 설정 저장 키. 지도만 바꾸던 때의 이름이며, 저장된 값을 잃지 않게 그대로 쓴다. */
export const COLOR_SCHEME_STORAGE_KEY = "zimdugo:map-color-scheme";
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/**
 * 인라인 스크립트가 남기는 window 속성. 플래그 결정과, 저장값을 읽어 속성을 맞추는 함수다.
 *
 * 하이드레이션이 실패하면 React 가 html 을 다시 그리며 속성을 지운다. 그때 다시 맞출 수
 * 있도록 남겨 둔다(desktop-layout-flag 와 같은 이유).
 */
const DARK_MODE_DECISION_KEY = "__zimdugoDarkMode";
const COLOR_SCHEME_SYNC_KEY = "__zimdugoSyncColorScheme";

/** 브라우저 주소창과 상태 표시줄 색. 다크에서는 화면 표면과 이어지게 한다. */
export const THEME_COLOR = {
  light: "#3bd569",
  dark: DARK_FIRST_PAINT_COLORS.surface,
} as const;

const isDarkModeEnabledByEnv =
  import.meta.env.VITE_FEATURE_DARK_MODE === "true";

/**
 * 첫 페인트 전에 테마 속성을 붙이는 인라인 스크립트.
 *
 * 저장된 설정과 기기 테마는 서버가 알 수 없다. React 가 뜬 뒤에 붙이면 다크 사용자에게
 * 흰 화면이 한 번 번쩍인다.
 */
export const APP_COLOR_SCHEME_SCRIPT = `
(function () {
  try {
    var enabled = ${JSON.stringify(isDarkModeEnabledByEnv)};
    var read = function (key) {
      // 저장소가 막힌 환경에서도 주소의 값과 기기 테마는 적용한다.
      try { return window.localStorage.getItem(key); } catch (_) { return null; }
    };
    var param = new URLSearchParams(window.location.search).get(${JSON.stringify(
      DARK_MODE_QUERY_PARAM,
    )});
    var hasParam = param === "1" || param === "0";
    if (hasParam) {
      try {
        window.localStorage.setItem(${JSON.stringify(DARK_MODE_STORAGE_KEY)}, param);
      } catch (_) {
      }
    }
    var choice = hasParam ? param : read(${JSON.stringify(DARK_MODE_STORAGE_KEY)});
    if (choice === "1") enabled = true;
    if (choice === "0") enabled = false;
    window[${JSON.stringify(DARK_MODE_DECISION_KEY)}] = enabled;

    var sync = function () {
      if (!enabled) return;
      var preference = read(${JSON.stringify(COLOR_SCHEME_STORAGE_KEY)});
      var isDark = preference === "dark" || (preference !== "light" &&
        !!window.matchMedia && window.matchMedia(${JSON.stringify(
          DARK_SCHEME_QUERY,
        )}).matches);
      if (isDark) {
        document.documentElement.setAttribute(${JSON.stringify(
          COLOR_SCHEME_ATTRIBUTE,
        )}, "dark");
      }
    };
    window[${JSON.stringify(COLOR_SCHEME_SYNC_KEY)}] = sync;
    sync();
  } catch (_) {
  }
})();
`;

/** 하이드레이션 실패로 지워진 속성을 다시 붙인다. 클라이언트에서만 부른다. */
export const restoreAppColorSchemeAttribute = () => {
  const sync = (window as unknown as Record<string, unknown>)[
    COLOR_SCHEME_SYNC_KEY
  ];
  if (typeof sync === "function") sync();
};

const setThemeColor = (themeColor: string) => {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", themeColor);
};

/** 지금 테마를 화면 전체에 적용한다. 플래그가 꺼져 있으면 늘 라이트로 둔다. */
export const applyAppColorScheme = (colorScheme: "light" | "dark") => {
  const isEnabled =
    (window as unknown as Record<string, unknown>)[DARK_MODE_DECISION_KEY] ===
    true;

  if (isEnabled && colorScheme === "dark") {
    document.documentElement.setAttribute(COLOR_SCHEME_ATTRIBUTE, "dark");
    setThemeColor(THEME_COLOR.dark);
    return;
  }

  document.documentElement.removeAttribute(COLOR_SCHEME_ATTRIBUTE);
  setThemeColor(THEME_COLOR.light);
};

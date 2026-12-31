import { afterEach, describe, expect, it, vi } from "vitest";

const ATTRIBUTE = "data-color-scheme";
const PREFERENCE_KEY = "zimdugo:map-color-scheme";

/** 환경 변수 값이 불러올 때 스크립트에 박히므로 사례마다 모듈을 새로 불러온다. */
const loadModule = async (envValue: "" | "true" | "false") => {
  vi.stubEnv("VITE_FEATURE_DARK_MODE", envValue);
  vi.resetModules();
  return import("./app-color-scheme");
};

const runScript = (script: string, search = "") => {
  window.history.replaceState(null, "", `/${search}`);
  new Function(script)();
};

const stubSystemDark = (matches: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches })),
  );
};

const readAttribute = () => document.documentElement.getAttribute(ATTRIBUTE);

describe("앱 전체 테마", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute(ATTRIBUTE);
    Reflect.deleteProperty(window, "__zimdugoDarkMode");
    Reflect.deleteProperty(window, "__zimdugoSyncColorScheme");
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("플래그가 꺼져 있으면 다크를 골라도 화면은 라이트로 둔다", async () => {
    stubSystemDark(true);
    window.localStorage.setItem(PREFERENCE_KEY, "dark");
    const { APP_COLOR_SCHEME_SCRIPT, applyAppColorScheme } =
      await loadModule("false");

    runScript(APP_COLOR_SCHEME_SCRIPT);
    expect(readAttribute()).toBeNull();

    applyAppColorScheme("dark");
    expect(readAttribute()).toBeNull();
  });

  it.each([
    { preference: "dark", isSystemDark: false, expected: "dark" },
    { preference: "light", isSystemDark: true, expected: null },
    { preference: "system", isSystemDark: true, expected: "dark" },
    { preference: "system", isSystemDark: false, expected: null },
    { preference: null, isSystemDark: true, expected: "dark" },
  ])(
    "설정이 $preference, 기기 다크가 $isSystemDark 이면 첫 페인트 전 속성은 $expected 다",
    async ({ preference, isSystemDark, expected }) => {
      stubSystemDark(isSystemDark);
      if (preference) window.localStorage.setItem(PREFERENCE_KEY, preference);
      const { APP_COLOR_SCHEME_SCRIPT } = await loadModule("true");

      runScript(APP_COLOR_SCHEME_SCRIPT);

      expect(readAttribute()).toBe(expected);
    },
  );

  it("?dark=1 로 켜면 다음 방문에도 기억하고 ?dark=0 으로 끈다", async () => {
    stubSystemDark(true);
    const { APP_COLOR_SCHEME_SCRIPT } = await loadModule("false");

    runScript(APP_COLOR_SCHEME_SCRIPT, "?dark=1");
    expect(readAttribute()).toBe("dark");

    document.documentElement.removeAttribute(ATTRIBUTE);
    runScript(APP_COLOR_SCHEME_SCRIPT);
    expect(readAttribute()).toBe("dark");

    document.documentElement.removeAttribute(ATTRIBUTE);
    runScript(APP_COLOR_SCHEME_SCRIPT, "?dark=0");
    expect(readAttribute()).toBeNull();
  });

  it("환경 변수를 정하지 않으면 켜 둔다", async () => {
    stubSystemDark(true);
    const { APP_COLOR_SCHEME_SCRIPT } = await loadModule("");

    runScript(APP_COLOR_SCHEME_SCRIPT);

    expect(readAttribute()).toBe("dark");
  });

  it("쓰는 중에 테마를 바꾸면 속성을 붙이고 뗀다", async () => {
    stubSystemDark(false);
    const { APP_COLOR_SCHEME_SCRIPT, applyAppColorScheme } =
      await loadModule("true");
    runScript(APP_COLOR_SCHEME_SCRIPT);

    applyAppColorScheme("dark");
    expect(readAttribute()).toBe("dark");

    applyAppColorScheme("light");
    expect(readAttribute()).toBeNull();
  });

  it("테마를 바꾸면 브라우저 주소창 색도 함께 바꾼다", async () => {
    stubSystemDark(false);
    const themeColor = document.createElement("meta");
    themeColor.name = "theme-color";
    document.head.append(themeColor);
    const { APP_COLOR_SCHEME_SCRIPT, applyAppColorScheme, THEME_COLOR } =
      await loadModule("true");
    runScript(APP_COLOR_SCHEME_SCRIPT);

    applyAppColorScheme("dark");
    expect(themeColor.content).toBe(THEME_COLOR.dark);

    applyAppColorScheme("light");
    expect(themeColor.content).toBe(THEME_COLOR.light);
    themeColor.remove();
  });

  it("하이드레이션 실패로 속성이 지워지면 다시 붙인다", async () => {
    stubSystemDark(true);
    const { APP_COLOR_SCHEME_SCRIPT, restoreAppColorSchemeAttribute } =
      await loadModule("true");
    runScript(APP_COLOR_SCHEME_SCRIPT);
    document.documentElement.removeAttribute(ATTRIBUTE);

    restoreAppColorSchemeAttribute();

    expect(readAttribute()).toBe("dark");
  });

  it("저장소가 막혀 있어도 기기 테마를 따른다", async () => {
    stubSystemDark(true);
    const { APP_COLOR_SCHEME_SCRIPT } = await loadModule("true");
    const getItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new DOMException("denied", "SecurityError");
      });

    runScript(APP_COLOR_SCHEME_SCRIPT);

    expect(getItem).toHaveBeenCalled();
    expect(readAttribute()).toBe("dark");
    getItem.mockRestore();
  });
});

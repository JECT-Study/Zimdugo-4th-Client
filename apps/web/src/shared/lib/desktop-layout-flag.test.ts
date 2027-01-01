import { afterEach, describe, expect, it } from "vitest";
import {
  DESKTOP_LAYOUT_FLAG_SCRIPT,
  isDesktopLayoutFlagOn,
  restoreDesktopLayoutFlagAttribute,
} from "./desktop-layout-flag";

const runFlagScript = (script: string, search: string) => {
  window.history.replaceState(null, "", `/${search}`);
  // 인라인으로 심는 스크립트를 그대로 돌려 본다.
  new Function(script)();
};

describe("데스크톱 레이아웃 플래그", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-desktop-layout");
    Reflect.deleteProperty(window, "__zimdugoDesktopLayout");
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("주소와 저장소에 값이 없으면 켜져 있다", () => {
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "");
    expect(isDesktopLayoutFlagOn()).toBe(true);
    expect(document.documentElement.getAttribute("data-desktop-layout")).toBe(
      "true",
    );
  });

  it("?desktop=0 으로 끄면 다음 방문에도 기억한다", () => {
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "?desktop=0");
    expect(isDesktopLayoutFlagOn()).toBe(false);

    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "");
    expect(isDesktopLayoutFlagOn()).toBe(false);
  });

  it("저장소가 막혀 있어도 주소의 값은 적용한다", () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    });
    try {
      runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "?desktop=0");
      expect(isDesktopLayoutFlagOn()).toBe(false);
    } finally {
      if (original) {
        Object.defineProperty(window, "localStorage", original);
      }
    }
  });

  it("껐던 브라우저도 ?desktop=1 로 다시 켠다", () => {
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "?desktop=0");
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "?desktop=1");
    expect(isDesktopLayoutFlagOn()).toBe(true);

    document.documentElement.removeAttribute("data-desktop-layout");
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "");
    expect(isDesktopLayoutFlagOn()).toBe(true);
  });

  it("하이드레이션 실패로 html 속성이 지워져도 켜진 상태를 유지하고 속성을 다시 붙인다", () => {
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "");
    // React 가 html 을 다시 그리며 모르는 속성을 지운 상황
    document.documentElement.removeAttribute("data-desktop-layout");

    expect(isDesktopLayoutFlagOn()).toBe(true);
    restoreDesktopLayoutFlagAttribute();
    expect(document.documentElement.getAttribute("data-desktop-layout")).toBe(
      "true",
    );
  });

  it("플래그가 꺼져 있으면 속성을 붙이지 않는다", () => {
    runFlagScript(DESKTOP_LAYOUT_FLAG_SCRIPT, "?desktop=0");
    restoreDesktopLayoutFlagAttribute();
    expect(document.documentElement.hasAttribute("data-desktop-layout")).toBe(
      false,
    );
  });
});

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const STORAGE_KEY = "zimdugo:map-color-scheme";

type MediaListener = (event: MediaQueryListEvent) => void;

const listeners = new Set<MediaListener>();

const stubMatchMedia = (matches: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      addEventListener: (_: string, listener: MediaListener) => {
        listeners.add(listener);
      },
      removeEventListener: (_: string, listener: MediaListener) => {
        listeners.delete(listener);
      },
    })),
  );
};

const emitSystemChange = (matches: boolean) => {
  for (const listener of listeners) {
    listener({ matches } as MediaQueryListEvent);
  }
};

/** 다른 탭이 저장값을 바꾼 상황. storage 이벤트는 바꾼 탭 밖에서만 울린다. */
const changeInOtherTab = (value: string) => {
  window.localStorage.setItem(STORAGE_KEY, value);
  window.dispatchEvent(
    new StorageEvent("storage", { key: STORAGE_KEY, newValue: value }),
  );
};

/** 스토어가 모듈 단위 싱글턴이라 케이스마다 새로 읽는다. */
const importStore = async () => {
  vi.resetModules();
  return import("./map-color-scheme-store");
};

beforeEach(() => {
  listeners.clear();
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("map-color-scheme-store", () => {
  it("저장값이 없으면 기기 설정을 따른다", async () => {
    stubMatchMedia(true);
    const { useMapColorScheme } = await importStore();

    const { result } = renderHook(() => useMapColorScheme());

    expect(result.current.colorScheme).toBe("dark");
  });

  it("기기 설정을 따르는 동안에는 그 변화를 즉시 반영한다", async () => {
    stubMatchMedia(false);
    const { useMapColorScheme } = await importStore();

    const { result } = renderHook(() => useMapColorScheme());
    expect(result.current.colorScheme).toBe("light");

    act(() => emitSystemChange(true));

    expect(result.current.colorScheme).toBe("dark");
  });

  it("직접 고르면 기기 설정을 더 따르지 않는다", async () => {
    stubMatchMedia(true);
    const { useMapColorScheme, useMapColorSchemePreference } =
      await importStore();

    const { result } = renderHook(() => ({
      ...useMapColorScheme(),
      ...useMapColorSchemePreference(),
    }));

    act(() => result.current.setPreference("light"));

    expect(result.current.colorScheme).toBe("light");

    act(() => emitSystemChange(true));

    expect(result.current.colorScheme).toBe("light");
  });

  it("헤더 전환은 지금 보이는 색의 반대를 고른다", async () => {
    stubMatchMedia(true);
    const { useMapColorScheme, useMapColorSchemePreference } =
      await importStore();

    const { result } = renderHook(() => ({
      ...useMapColorScheme(),
      ...useMapColorSchemePreference(),
    }));
    expect(result.current.preference).toBe("system");

    act(() => result.current.toggleColorScheme());

    expect(result.current.preference).toBe("light");
    expect(result.current.colorScheme).toBe("light");
  });

  it("헤더 전환이 기기 설정과 같아져도 누른 색으로 고정한다", async () => {
    stubMatchMedia(true);
    const { useMapColorScheme, useMapColorSchemePreference } =
      await importStore();

    const { result } = renderHook(() => ({
      ...useMapColorScheme(),
      ...useMapColorSchemePreference(),
    }));

    act(() => result.current.toggleColorScheme());
    expect(result.current.preference).toBe("light");

    act(() => result.current.toggleColorScheme());
    expect(result.current.preference).toBe("dark");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("dark");

    // 고정했으므로 기기 설정이 바뀌어도 그대로다.
    act(() => emitSystemChange(false));
    expect(result.current.colorScheme).toBe("dark");
  });

  it("설정에서 고른 값은 헤더를 두 번 눌러도 그대로 돌아온다", async () => {
    stubMatchMedia(false);
    const { useMapColorScheme, useMapColorSchemePreference } =
      await importStore();

    const { result } = renderHook(() => ({
      ...useMapColorScheme(),
      ...useMapColorSchemePreference(),
    }));

    act(() => result.current.setPreference("light"));
    act(() => result.current.toggleColorScheme());
    act(() => result.current.toggleColorScheme());

    expect(result.current.preference).toBe("light");
  });

  it("다른 탭에서 고른 값을 바로 반영한다", async () => {
    stubMatchMedia(false);
    const { useMapColorScheme } = await importStore();

    const { result } = renderHook(() => useMapColorScheme());
    expect(result.current.colorScheme).toBe("light");

    act(() => changeInOtherTab("dark"));

    expect(result.current.colorScheme).toBe("dark");
  });

  it("다시 구독할 때 그 사이 다른 탭에서 바뀐 값을 반영한다", async () => {
    stubMatchMedia(false);
    const { useMapColorScheme } = await importStore();

    const first = renderHook(() => useMapColorScheme());
    first.unmount();

    changeInOtherTab("dark");

    const second = renderHook(() => useMapColorScheme());
    expect(second.result.current.colorScheme).toBe("dark");
  });

  it("저장이 막혀 있어도 화면을 옮길 때 고른 값을 지킨다", async () => {
    stubMatchMedia(false);
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    const { useMapColorSchemePreference } = await importStore();

    const first = renderHook(() => useMapColorSchemePreference());
    act(() => first.result.current.setPreference("dark"));
    first.unmount();

    const second = renderHook(() => useMapColorSchemePreference());
    expect(setItem).toHaveBeenCalled();
    expect(second.result.current.preference).toBe("dark");
    setItem.mockRestore();
  });

  it("고른 값을 저장해 다음 방문에 되살린다", async () => {
    stubMatchMedia(true);
    const first = await importStore();

    const { result } = renderHook(() => first.useMapColorSchemePreference());
    act(() => result.current.setPreference("dark"));

    const second = await importStore();
    const revisited = renderHook(() => second.useMapColorSchemePreference());

    expect(revisited.result.current.preference).toBe("dark");
  });

  it("다시 구독할 때 그 사이 바뀐 기기 설정을 반영한다", async () => {
    stubMatchMedia(false);
    const { useMapColorScheme } = await importStore();

    const first = renderHook(() => useMapColorScheme());
    expect(first.result.current.colorScheme).toBe("light");
    first.unmount();

    // 아무도 듣고 있지 않은 동안 기기 테마가 바뀐다.
    stubMatchMedia(true);

    const second = renderHook(() => useMapColorScheme());
    expect(second.result.current.colorScheme).toBe("dark");
  });
});

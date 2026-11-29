import { desktopMediaQuery } from "@repo/ui/tokens/layout/layout.css";
import { useState } from "react";
import { useIsomorphicLayoutEffect } from "#/shared/hooks/useIsomorphicLayoutEffect";
import { isDesktopLayoutFlagOn } from "#/shared/lib/desktop-layout-flag";

/**
 * 데스크톱 레이아웃(1200px~)으로 그리는 중인지.
 *
 * 폭만 보지 않고 기능 플래그도 본다. 플래그가 꺼져 있으면 CSS 도 모바일 배치 그대로라,
 * 여기서만 데스크톱이라고 하면 시트 경계 같은 숫자가 화면과 어긋난다.
 *
 * 배치는 CSS 미디어 쿼리가 정한다. 이 훅은 JS 가 숫자로 잡는 값(시트 스냅 경계 등)을
 * 같은 기준에 맞추는 데만 쓴다.
 *
 * 첫 렌더는 false 로 시작하고 그리기 전에 실제 값으로 맞춘다. 서버는 화면 폭을 몰라
 * 늘 모바일로 그리므로, 첫 렌더부터 다르게 쓰면 하이드레이션이 갈린다.
 * (useSafeAreaInsetTop 과 같은 방식)
 */
/**
 * 지금 이 순간 데스크톱 레이아웃인지 바로 읽는다.
 *
 * 훅의 값은 첫 렌더에 false 로 시작하므로, 첫 이펙트에서 "모바일이다" 를 근거로
 * 무언가를 해야 할 때는 이 값을 함께 본다.
 */
export const readIsDesktopLayout = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  isDesktopLayoutFlagOn() &&
  window.matchMedia(desktopMediaQuery).matches;

export const useIsDesktopLayout = () => {
  const [isDesktopLayout, setIsDesktopLayout] = useState(false);

  useIsomorphicLayoutEffect(() => {
    if (typeof window.matchMedia !== "function" || !isDesktopLayoutFlagOn()) {
      return;
    }

    const query = window.matchMedia(desktopMediaQuery);
    const sync = () => setIsDesktopLayout(query.matches);

    sync();
    query.addEventListener("change", sync);

    return () => query.removeEventListener("change", sync);
  }, []);

  return isDesktopLayout;
};

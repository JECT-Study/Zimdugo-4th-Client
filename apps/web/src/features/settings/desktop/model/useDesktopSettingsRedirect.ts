import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { stripLocalePathPrefix } from "#/shared/i18n/locales";
import { resolveDesktopSettingsTarget } from "./desktop-settings-section";

/**
 * 데스크톱에서 모바일 설정 화면 주소(`/settings/*`, `/notices`, `/my/*`)로 들어오면
 * 지도 위 설정 모달 주소(`/?settings=…`)로 바꿔 준다.
 *
 * 링크·새로고침·로그인 뒤 돌아오기가 모두 이 주소들로 오므로, 데스크톱에서도 같은
 * 하위 페이지가 모달 안에서 열리게 한다. 기록은 바꿔치기해 뒤로가기가 이 주소에
 * 다시 걸리지 않는다.
 */
export const useDesktopSettingsRedirect = () => {
  const navigate = useNavigate();
  const isDesktopLayout = useIsDesktopLayout();
  const pathname = useRouterState({
    select: (state) => stripLocalePathPrefix(state.location.pathname),
  });

  useEffect(() => {
    if (!isDesktopLayout) return;

    const target = resolveDesktopSettingsTarget(pathname);
    if (!target) return;

    void navigate({
      to: "/",
      search: {
        settings: target.section,
        ...(target.notice !== undefined ? { notice: target.notice } : {}),
      },
      replace: true,
    });
  }, [isDesktopLayout, pathname, navigate]);
};

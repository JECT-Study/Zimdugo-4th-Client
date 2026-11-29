import type { useNavigate } from "@tanstack/react-router";
import { readIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { useLoginModalStore } from "#/shared/store/loginModalStore";

type Navigate = ReturnType<typeof useNavigate>;

/**
 * 로그인 화면을 연다. 데스크톱은 지금 화면 위 로그인 모달, 모바일은 `/login` 화면.
 *
 * 로그인으로 가는 길(설정의 로그인, 로그인 필요 팝업, 로그인 실패 뒤 재시도)이 모두
 * 여기를 거쳐야 데스크톱에서 갑자기 전체 화면 로그인 페이지로 넘어가지 않는다.
 */
export const openLogin = ({
  navigate,
  returnPath,
  replace = false,
}: {
  navigate: Navigate;
  returnPath: string;
  replace?: boolean;
}) => {
  if (readIsDesktopLayout()) {
    useLoginModalStore.getState().open(returnPath);
    return;
  }

  void navigate({
    to: "/login",
    search: { returnPath, code: undefined },
    replace,
  });
};

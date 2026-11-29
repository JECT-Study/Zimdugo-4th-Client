import { m } from "@repo/i18n";
import { IconChevronLeft13 } from "@repo/ui/assets/icons";
import {
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
  useSearch,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { useRedirectWhenAuthenticated } from "#/features/auth/sign-in/hooks/useRedirectWhenAuthenticated";
import { useSocialLoginPopup } from "#/features/auth/sign-in/hooks/useSocialLoginPopup";
import { resolveSafeReturnPath } from "#/features/auth/sign-in/model/safe-return-path";
import { LoginBrandLogo } from "#/features/auth/sign-in/ui/LoginBrandLogo";
import {
  loginBackButtonInlineFallbackStyle,
  loginLogoInlineFallbackStyle,
  loginPageInlineFallbackStyle,
  loginStackInlineFallbackStyle,
} from "#/features/auth/sign-in/ui/login-page-fallback";
import { SocialLoginStack } from "#/features/auth/sign-in/ui/social-login-stack/SocialLoginStack";
import { useLoginPageStyleReady } from "#/features/auth/sign-in/ui/useLoginPageStyleReady";
import { createNoIndexNoFollowHead } from "#/features/seo/model/robots-meta";
import { useIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { useAuthStore } from "#/shared/store/authStore";
import { useLoginModalStore } from "#/shared/store/loginModalStore";
import { backButton, backIcon, loginStack, logo, page } from "./-login.css.ts";

export const Route = createFileRoute("/login")({
  head: createNoIndexNoFollowHead,
  beforeLoad: ({ search }) => {
    // 이미 로그인된 사용자가 명시적으로 /login에 접근하면 리다이렉트
    // SSR 환경에서는 Zustand persist(로컬스토리지/쿠키) 상태를 서버에서 즉시 읽기 어려우므로 일단 가드를 통과시킵니다.
    // TODO: 추후 2번 방식(HttpOnly 쿠키 직접 확인) 적용 시, 서버(SSR) 컨텍스트에서 헤더를 읽어 isAuthenticated를 판단하도록 개선 필요
    if (
      typeof window !== "undefined" &&
      useAuthStore.getState().isAuthenticated
    ) {
      throw redirect({
        to: resolveSafeReturnPath(
          (search as Record<string, unknown>).returnPath,
        ),
        replace: true,
      });
    }
  },
  component: LoginPage,
  validateSearch: (
    search: Record<string, unknown>,
  ): { returnPath: string; code?: string; popupId?: string } => {
    const returnPath = (search.returnPath as string) || "/";
    const code = search.code as string | undefined;
    // 팝업 안으로 돌아온 결과를 구분한다. 지우면 팝업이 결과를 알리지 못하고
    // 제 창에서 로그인을 마쳐 버린다.
    const popupId =
      typeof search.popupId === "string" ? search.popupId : undefined;

    return {
      returnPath,
      ...(code ? { code } : {}),
      ...(popupId ? { popupId } : {}),
    };
  },
});

function LoginPage() {
  const { code, popupId, returnPath } = useSearch({ from: "/login" });
  const { isStyleReady, isStyleTimedOut } = useLoginPageStyleReady();
  const navigate = useNavigate();
  const isDesktopLayout = useIsDesktopLayout();

  // beforeLoad가 다시 실행되지 않는 뒤로가기·bfcache 복원 경로까지 막는다.
  // OAuth 콜백 처리 중에는 useLoginResultHandler가 이동을 담당하므로 비활성화한다.
  useRedirectWhenAuthenticated({ returnPath, isEnabled: !code });

  // 데스크톱에서 /login 을 직접 열면 지도 위 로그인 모달로 옮긴다. 소셜 로그인 결과가
  // 돌아온 주소(code, popupId)는 이 화면이 처리해야 하므로 그대로 둔다.
  useEffect(() => {
    if (!isDesktopLayout || code || popupId) return;

    // 주소에서 온 값이라 저장할 때 내부 경로로 정리한다. 지금은 쓰는 쪽
    // (useSocialLoginPopup)도 정리하지만, 저장된 값을 바로 이동에 쓰게 되어도 안전하게 한다.
    useLoginModalStore.getState().open(resolveSafeReturnPath(returnPath));
    void navigate({ to: "/", replace: true });
  }, [isDesktopLayout, code, popupId, returnPath, navigate]);

  // 소셜 로그인 콜백으로 돌아온 경우, UI를 숨겨 화면 깜빡임 방지 (Hydration 에러 방지를 위해 구조는 유지)
  const isProcessing = !!code;

  if (isProcessing) {
    return (
      <div
        className={page}
        style={{
          opacity: 0,
          pointerEvents: "none",
          transition: "opacity 0.2s ease-in-out",
        }}
      >
        <LoginPageContent applyFallbackStyle={false} returnPath={returnPath} />
      </div>
    );
  }

  // VE CSS 아직 미적용: 인라인 fallback 스타일로 즉시 렌더링해 skeleton 컴포넌트 없이 레이아웃 유지
  const applyFallbackStyle = !isStyleReady || isStyleTimedOut;

  return (
    <div
      className={page}
      style={applyFallbackStyle ? loginPageInlineFallbackStyle : undefined}
    >
      <LoginPageContent
        applyFallbackStyle={applyFallbackStyle}
        returnPath={returnPath}
      />
    </div>
  );
}

function LoginPageContent({
  applyFallbackStyle,
  returnPath,
}: {
  applyFallbackStyle: boolean;
  returnPath: string;
}) {
  const { startLogin } = useSocialLoginPopup({ returnPath });

  return (
    <>
      <LoginBackButton
        applyFallbackStyle={applyFallbackStyle}
        returnPath={returnPath}
      />
      <div
        className={logo}
        style={applyFallbackStyle ? loginLogoInlineFallbackStyle : undefined}
      >
        <LoginBrandLogo />
      </div>
      <SocialLoginStack
        className={loginStack}
        returnPath={returnPath}
        onLogin={startLogin}
        stackFallbackStyle={
          applyFallbackStyle ? loginStackInlineFallbackStyle : undefined
        }
        applyFallbackStyle={applyFallbackStyle}
      />
    </>
  );
}

function LoginBackButton({
  applyFallbackStyle,
  returnPath,
}: {
  applyFallbackStyle: boolean;
  returnPath: string;
}) {
  const router = useRouter();

  const handleBack = () => {
    // 앱 안에서 진입했으면 직전 화면으로, 외부 링크·새로고침으로 바로 들어왔으면
    // 돌아갈 히스토리가 없으므로 returnPath로 보낸다.
    if (router.history.canGoBack()) {
      router.history.back();
      return;
    }

    router.navigate({
      to: resolveSafeReturnPath(returnPath),
      replace: true,
    });
  };

  return (
    <button
      type="button"
      className={backButton}
      style={
        applyFallbackStyle ? loginBackButtonInlineFallbackStyle : undefined
      }
      onClick={handleBack}
      aria-label={m.login_back_aria()}
    >
      <IconChevronLeft13 className={backIcon} />
    </button>
  );
}

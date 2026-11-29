import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { removePersonalizedQueries } from "#/shared/lib/invalidate-personalized-queries";
import { useLoginResultStore } from "#/shared/store/loginResultStore";
import { authService } from "../../features/auth/sign-in/api/authService";
import { useAuthStore } from "../store/authStore";

export const useAuth = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, email, userId } = useAuthStore();

  const login = (
    provider: "naver" | "kakao" | "google",
    returnPath?: string,
  ) => {
    const callbackUrl = "/login";
    const query = returnPath
      ? `?returnPath=${encodeURIComponent(returnPath)}`
      : "";
    const absoluteCallbackUrl = `${window.location.origin}${callbackUrl}${query}`;

    const baseUrl =
      import.meta.env.VITE_API_BASE_URL ??
      (import.meta.env.DEV ? "http://localhost:8080" : "");

    window.location.href = `${baseUrl}/oauth2/authorization/${provider}?callbackUrl=${encodeURIComponent(absoluteCallbackUrl)}`;
  };

  /**
   * 로그아웃. 로그인을 마쳤을 때와 같이 화면을 처음부터 다시 그리고 결과를 알린다.
   *
   * 홈으로 바꿔치기해 이동하면 설정 화면·모달이 닫히고, 개인화 데이터는 지운 뒤
   * 손님 기준으로 다시 받는다. 로그아웃 요청이 실패해도 이동은 하지만, 알림은
   * 실제로 로그아웃됐을 때만 띄운다.
   */
  const logout = async () => {
    let isLoggedOut = false;
    try {
      await authService.logout();
      isLoggedOut = true;
    } finally {
      removePersonalizedQueries(queryClient);
      // 목적지로 완전히 이동한 뒤 알린다(로그인 결과와 같은 순서).
      await navigate({ to: "/", replace: true });
      if (isLoggedOut) {
        useLoginResultStore.getState().open("logout");
      }
    }
  };

  return { isAuthenticated, email, userId, login, logout };
};

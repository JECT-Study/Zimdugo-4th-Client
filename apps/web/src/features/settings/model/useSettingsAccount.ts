import { m } from "@repo/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { useUser } from "#/entities/user/hooks/useUser";
import { authService } from "#/features/auth/sign-in/api/authService";
import { openLogin } from "#/features/auth/sign-in/model/open-login";
import { useProfileImageChange } from "#/features/my/hooks/useProfileImageChange";
import { resolveSocialProviders } from "#/features/settings/lib/resolve-social-providers";
import { useAuth } from "#/shared/hooks/useAuth";
import { removePersonalizedQueries } from "#/shared/lib/invalidate-personalized-queries";

/**
 * 설정의 계정 부분(프로필 사진·로그인·로그아웃·회원탈퇴).
 *
 * 모바일 설정 화면과 데스크톱 설정 모달이 같이 쓴다. 확인 팝업은
 * SettingsAccountPopups 에 이 훅의 반환값을 그대로 넘겨 그린다.
 */
export const useSettingsAccount = ({
  isProfileEnabled,
}: {
  /** 프로필을 받아 올지. 설정 첫 화면(또는 모달)이 보일 때만 켠다. */
  isProfileEnabled: boolean;
}) => {
  // 1. Hooks
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, logout } = useAuth();
  const { data: profile, isPending: isProfilePending } = useUser(
    isAuthenticated && isProfileEnabled,
  );
  const profileImage = useProfileImageChange();
  const [isLogoutPopupOpen, setIsLogoutPopupOpen] = useState(false);
  const [isWithdrawPopupOpen, setIsWithdrawPopupOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const profileImageButtonRef = useRef<HTMLButtonElement | null>(null);

  // 2. Derived values
  const isGuest = !isAuthenticated;
  const isProfileReady = isGuest || !isProfilePending;
  const email = isAuthenticated ? (profile?.email ?? "") : m.my_guest_label();
  const providers = isAuthenticated
    ? resolveSocialProviders(profile?.providers)
    : [];

  // 3. Event handlers
  const handleCloseImagePreview = useCallback(() => {
    setPreviewImageUrl(null);
    profileImageButtonRef.current?.focus();
  }, []);

  /** 확인 팝업·사진 원본 보기를 모두 닫는다. 설정을 떠날 때 다음에 다시 뜨지 않게 한다. */
  const resetPopups = useCallback(() => {
    setIsLogoutPopupOpen(false);
    setIsWithdrawPopupOpen(false);
    setPreviewImageUrl(null);
    profileImage.setIsErrorPopupOpen(false);
  }, [profileImage.setIsErrorPopupOpen]);

  const handleLogin = () => {
    // 데스크톱은 /settings 가 설정 모달 주소로 바뀌므로, 로그인을 마치면 모달로 돌아온다.
    openLogin({ navigate, returnPath: "/settings" });
  };

  const handleProfileImagePress = () => {
    if (isGuest) {
      handleLogin();
      return;
    }

    if (profile?.profileImageUrl) {
      setPreviewImageUrl(profile.profileImageUrl);
    }
  };

  const handleConfirmLogout = () => {
    void logout();
  };

  const handleConfirmWithdraw = async () => {
    try {
      await authService.withdraw();
      removePersonalizedQueries(queryClient);
      navigate({ to: "/", replace: true });
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Failed to withdraw account:", error);
      }
      alert(m.settings_withdraw_failed());
    }
  };

  return {
    isGuest,
    isProfileReady,
    email,
    providers,
    profileImageUrl: profile?.profileImageUrl,
    profileImage,
    profileImageButtonRef,
    previewImageUrl,
    isLogoutPopupOpen,
    setIsLogoutPopupOpen,
    isWithdrawPopupOpen,
    setIsWithdrawPopupOpen,
    handleCloseImagePreview,
    resetPopups,
    handleLogin,
    handleProfileImagePress,
    handleConfirmLogout,
    handleConfirmWithdraw,
  };
};

export type SettingsAccount = ReturnType<typeof useSettingsAccount>;

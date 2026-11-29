import { m } from "@repo/i18n";
import { IconX24 } from "@repo/ui/assets/icons";
import { useEffect } from "react";
import { Dialog, Modal, ModalOverlay } from "react-aria-components";
import { useSocialLoginPopup } from "#/features/auth/sign-in/hooks/useSocialLoginPopup";
import { useIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { useAuthStore } from "#/shared/store/authStore";
import { useLoginModalStore } from "#/shared/store/loginModalStore";
import {
  desktopModalDialog,
  desktopModalIconButton,
  desktopModalOverlay,
} from "#/shared/ui/desktop-modal.css.ts";
import {
  closeButton,
  content,
  loginStack,
  logo,
} from "./DesktopLoginModal.css.ts";
import { LoginBrandLogo } from "./LoginBrandLogo";
import { SocialLoginStack } from "./social-login-stack/SocialLoginStack";

/**
 * 데스크톱 로그인 모달. 설정 모달과 같은 크기로 지금 화면 위에 뜬다.
 *
 * 열기는 openLogin 이 한다. 로그인을 마치면 `/login` 과 같이 returnPath 로 옮기고
 * (useSocialLoginPopup → applyLoginResult), 로그인 상태가 되면 스스로 닫힌다.
 */
export function DesktopLoginModal() {
  // 1. Hooks
  const isDesktopLayout = useIsDesktopLayout();
  const { isOpen, returnPath, close } = useLoginModalStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { startLogin } = useSocialLoginPopup({ returnPath });

  // 3. Event handlers
  const handleOpenChange = (nextIsOpen: boolean) => {
    if (!nextIsOpen) close();
  };

  // 4. Side effects
  useEffect(() => {
    if (isOpen && isAuthenticated) close();
  }, [isOpen, isAuthenticated, close]);

  // 창을 좁혀 모바일이 되면 모달을 내린다. 모바일은 /login 화면으로 로그인한다.
  useEffect(() => {
    if (isOpen && !isDesktopLayout) close();
  }, [isOpen, isDesktopLayout, close]);

  // 5. Early returns
  if (!isOpen || !isDesktopLayout) {
    return null;
  }

  // 6. JSX return
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={handleOpenChange}
      className={desktopModalOverlay}
    >
      <Modal>
        <Dialog
          className={desktopModalDialog}
          aria-label={m.auth_required_login()}
        >
          <div className={content}>
            <button
              type="button"
              className={[desktopModalIconButton, closeButton].join(" ")}
              aria-label={m.login_close_aria()}
              onClick={close}
            >
              <IconX24 />
            </button>

            <div className={logo}>
              <LoginBrandLogo />
            </div>

            <SocialLoginStack
              className={loginStack}
              returnPath={returnPath}
              onLogin={startLogin}
            />
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

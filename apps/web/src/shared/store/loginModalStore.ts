import { create } from "zustand";

interface LoginModalState {
  isOpen: boolean;
  /** 로그인을 마치면 갈 곳. `/login` 의 returnPath 와 같은 뜻이다. */
  returnPath: string;
  open: (returnPath?: string) => void;
  close: () => void;
}

/**
 * 데스크톱 로그인 모달. 데스크톱은 `/login` 화면으로 떠나지 않고 지금 화면 위에서
 * 로그인한다. 주소에는 남기지 않는다(소셜 로그인은 팝업 창에서 진행된다).
 */
export const useLoginModalStore = create<LoginModalState>((set) => ({
  isOpen: false,
  returnPath: "/",
  open: (returnPath = "/") => set({ isOpen: true, returnPath }),
  close: () => set({ isOpen: false }),
}));

import { create } from "zustand";

/** 로그인·로그아웃 결과 알림. 로그아웃도 로그인과 같은 팝업으로 알린다. */
type LoginResultType = "success" | "failure" | "logout";

interface LoginResultState {
  isOpen: boolean;
  type: LoginResultType | null;
  onCloseCallback?: () => void;
  open: (type: LoginResultType, onCloseCallback?: () => void) => void;
  close: () => void;
  forceClose: () => void;
}

export const useLoginResultStore = create<LoginResultState>((set, get) => ({
  isOpen: false,
  type: null,
  onCloseCallback: undefined,
  open: (type, onCloseCallback) => set({ isOpen: true, type, onCloseCallback }),
  close: () => {
    const { onCloseCallback } = get();
    set({ isOpen: false, type: null, onCloseCallback: undefined });
    if (onCloseCallback) onCloseCallback();
  },
  forceClose: () =>
    set({ isOpen: false, type: null, onCloseCallback: undefined }),
}));

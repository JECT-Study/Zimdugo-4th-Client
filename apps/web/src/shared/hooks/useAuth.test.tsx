// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLoginResultStore } from "#/shared/store/loginResultStore";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
}));

vi.mock("../../features/auth/sign-in/api/authService", () => ({
  authService: { logout: mocks.logout },
}));

const { useAuth } = await import("./useAuth");

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

describe("useAuth 로그아웃", () => {
  beforeEach(() => {
    mocks.logout.mockReset();
    mocks.navigate.mockReset().mockResolvedValue(undefined);
    useLoginResultStore.getState().forceClose();
  });

  it("로그아웃하면 홈으로 바꿔치기해 이동한 뒤 결과 팝업을 띄운다", async () => {
    mocks.logout.mockResolvedValue(undefined);
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.logout();
    });

    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/", replace: true });
    expect(useLoginResultStore.getState()).toMatchObject({
      isOpen: true,
      type: "logout",
    });
  });

  it("로그아웃 요청이 실패하면 결과 팝업을 띄우지 않는다", async () => {
    mocks.logout.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.logout().catch(() => undefined);
    });

    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/", replace: true });
    expect(useLoginResultStore.getState().isOpen).toBe(false);
  });
});

import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "#/shared/store/authStore";

const mocks = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("#/features/auth/sign-in/api/authService", () => ({
  authService: { refresh: mocks.refresh },
}));

const { httpPost, canRetryWithRefreshedAuth } = await import("./apiClient");

/** 첫 호출은 401, 그 뒤는 성공을 돌려주는 어댑터. 보낸 Authorization 을 모은다. */
const createAdapter = () => {
  const sentAuthorizations: Array<string | undefined> = [];
  const adapter = async (
    config: InternalAxiosRequestConfig,
  ): Promise<AxiosResponse> => {
    sentAuthorizations.push(config.headers.Authorization as string | undefined);

    if (sentAuthorizations.length === 1) {
      throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, null, {
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config,
        data: {},
      });
    }

    return { status: 200, statusText: "OK", headers: {}, config, data: {} };
  };

  return { adapter, sentAuthorizations };
};

describe("401 뒤 토큰 갱신 재시도", () => {
  beforeEach(() => {
    mocks.refresh.mockReset();
    useAuthStore.setState({
      accessToken: "token-a",
      userId: 1,
      email: "a@example.com",
      provider: "google",
      isAuthenticated: true,
    });
  });

  it("같은 사용자로 갱신되면 새 토큰으로 다시 보낸다", async () => {
    mocks.refresh.mockResolvedValue({
      accessToken: "token-a2",
      userId: 1,
      email: "a@example.com",
      provider: "google",
    });
    const { adapter, sentAuthorizations } = createAdapter();

    await httpPost("/api/v1/favorites/9", undefined, { adapter });

    expect(sentAuthorizations).toEqual(["Bearer token-a", "Bearer token-a2"]);
  });

  it("그사이 다른 계정으로 갱신되면 앞 계정의 요청을 다시 보내지 않는다", async () => {
    mocks.refresh.mockResolvedValue({
      accessToken: "token-b",
      userId: 2,
      email: "b@example.com",
      provider: "kakao",
    });
    const { adapter, sentAuthorizations } = createAdapter();

    await expect(
      httpPost("/api/v1/favorites/9", undefined, { adapter }),
    ).rejects.toBeInstanceOf(AxiosError);

    expect(sentAuthorizations).toEqual(["Bearer token-a"]);
    // 갱신 자체는 유효하므로 새 계정 상태는 반영된다.
    expect(useAuthStore.getState().userId).toBe(2);
  });

  it("새로고침 직후 토큰 없이 보낸 요청은 갱신한 토큰으로 다시 보낸다", async () => {
    // 쿠키에는 로그인 여부만 남아 토큰과 사용자 번호가 아직 없다.
    useAuthStore.setState({ accessToken: null, userId: null });
    mocks.refresh.mockResolvedValue({
      accessToken: "token-a",
      userId: 1,
      email: "a@example.com",
      provider: "google",
    });
    const { adapter, sentAuthorizations } = createAdapter();

    await httpPost("/api/v1/favorites/9", undefined, { adapter });

    expect(sentAuthorizations).toEqual([undefined, "Bearer token-a"]);
  });
});

describe("canRetryWithRefreshedAuth", () => {
  it("토큰을 실어 보냈는데 사용자를 모르면 다시 보내지 않는다", () => {
    expect(
      canRetryWithRefreshedAuth(
        { _sentWithToken: true, _sentAsUserId: null },
        1,
      ),
    ).toBe(false);
  });

  it("토큰을 실어 보낸 사용자와 갱신된 사용자가 같을 때만 다시 보낸다", () => {
    expect(
      canRetryWithRefreshedAuth({ _sentWithToken: true, _sentAsUserId: 1 }, 1),
    ).toBe(true);
    expect(
      canRetryWithRefreshedAuth({ _sentWithToken: true, _sentAsUserId: 1 }, 2),
    ).toBe(false);
  });
});

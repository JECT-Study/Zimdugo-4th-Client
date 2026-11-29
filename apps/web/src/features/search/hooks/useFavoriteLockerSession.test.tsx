import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LockerDetailItem } from "#/entities/locker/model/locker-detail";
import { LOCKER_PINS_QUERY_KEY } from "#/entities/map/model/useLockerMarkers";
import {
  addFavoriteLocker,
  removeFavoriteLocker,
} from "#/shared/api/favorite-lockers";
import type { LockerPinItemResponse } from "#/shared/api/lockers";
import { useAuthStore } from "#/shared/store/authStore";
import { useFavoriteLockerSession } from "./useFavoriteLockerSession";

type LockerPinItem = Extract<LockerPinItemResponse, { pinType: "LOCKER" }>;

vi.mock("#/shared/api/favorite-lockers", () => ({
  addFavoriteLocker: vi.fn(),
  removeFavoriteLocker: vi.fn(),
}));

const createWrapper =
  (queryClient: QueryClient) =>
  ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const createLockerDetail = (
  overrides: Partial<LockerDetailItem> = {},
): LockerDetailItem => ({
  itemType: "LOCKER",
  lockerId: 9,
  title: "테스트 보관함",
  address: "서울시 테스트구",
  categoryLabel: "지하철역",
  updatedLabel: "방금 업데이트",
  distanceLabel: "100m",
  isFavorite: false,
  ...overrides,
});

const createLockerPin = (
  overrides: Partial<LockerPinItem> = {},
): LockerPinItem => ({
  pinType: "LOCKER",
  lockerId: 9,
  placeId: null,
  latitude: 37.5,
  longitude: 127,
  isFavorite: false,
  lockerCount: null,
  pinCount: null,
  bounds: null,
  ...overrides,
});

describe("useFavoriteLockerSession", () => {
  beforeEach(() => {
    vi.mocked(addFavoriteLocker).mockReset();
    vi.mocked(removeFavoriteLocker).mockReset();
    useAuthStore.setState({
      accessToken: "token",
      userId: 1,
      email: "test@example.com",
      provider: "google",
      isAuthenticated: true,
    });
  });

  it("계정이 바뀌면 앞 계정의 대기 변경을 새 계정으로 보내지 않는다", async () => {
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.toggle(9, true, false);
    });
    expect(result.current.pending.get(9)).toBe(true);

    // 로그아웃한 뒤 다른 계정으로 로그인한다.
    act(() => {
      useAuthStore.setState({
        accessToken: null,
        userId: null,
        isAuthenticated: false,
      });
    });
    act(() => {
      useAuthStore.setState({
        accessToken: "other-token",
        userId: 2,
        isAuthenticated: true,
      });
    });

    expect(result.current.pending.size).toBe(0);
    await act(async () => {
      await result.current.flush();
    });
    expect(addFavoriteLocker).not.toHaveBeenCalled();
  });

  it("앞 요청을 기다리던 상세 변경은 그사이 계정이 바뀌면 보내지 않는다", async () => {
    const queryClient = createQueryClient();
    let resolveAddRequest: () => void = () => undefined;
    vi.mocked(addFavoriteLocker).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAddRequest = () => resolve();
        }),
    );
    vi.mocked(removeFavoriteLocker).mockResolvedValue(undefined);
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    let addRequest: Promise<void> | undefined;
    let removeRequest: Promise<void> | undefined;
    act(() => {
      addRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));
    act(() => {
      removeRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail({ isFavorite: true }),
        false,
        true,
      );
    });

    // 앞 요청이 끝나기 전에 다른 계정으로 바뀐다.
    act(() => {
      useAuthStore.setState({
        accessToken: "other-token",
        userId: 2,
        isAuthenticated: true,
      });
    });
    await act(async () => {
      resolveAddRequest();
      await addRequest;
      await removeRequest;
    });

    expect(removeFavoriteLocker).not.toHaveBeenCalled();
  });

  it("늦게 끝난 앞 계정의 flush 가 새 계정의 대기 변경을 지우지 않는다", async () => {
    const queryClient = createQueryClient();
    let resolveAddRequest: () => void = () => undefined;
    vi.mocked(addFavoriteLocker).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAddRequest = () => resolve();
        }),
    );
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.toggle(9, true, false);
    });
    let flushRequest: Promise<{ hadChanges: boolean }> | undefined;
    act(() => {
      flushRequest = result.current.flush();
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));

    // 응답 전에 다른 계정으로 바뀌고, 새 계정이 같은 보관함을 누른다.
    act(() => {
      useAuthStore.setState({
        accessToken: "other-token",
        userId: 2,
        isAuthenticated: true,
      });
    });
    act(() => {
      result.current.toggle(9, true, false);
    });
    expect(result.current.pending.get(9)).toBe(true);

    await act(async () => {
      resolveAddRequest();
      await flushRequest;
    });

    expect(result.current.pending.get(9)).toBe(true);
  });

  it("새 계정의 상세 변경은 앞 계정의 진행 중 요청을 기다리거나 그 결과로 건너뛰지 않는다", async () => {
    const queryClient = createQueryClient();
    let resolveFirstAdd: () => void = () => undefined;
    vi.mocked(addFavoriteLocker)
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveFirstAdd = () => resolve();
          }),
      )
      .mockResolvedValue(undefined);
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    let firstRequest: Promise<void> | undefined;
    act(() => {
      firstRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));

    act(() => {
      useAuthStore.setState({
        accessToken: "other-token",
        userId: 2,
        isAuthenticated: true,
      });
    });

    // 새 계정도 같은 보관함을 추가한다. 서버 상태는 새 계정 기준 false 다.
    let secondRequest: Promise<void> | undefined;
    act(() => {
      secondRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    // 앞 계정의 요청이 끝나기 전에 바로 보낸다.
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(2));

    await act(async () => {
      resolveFirstAdd();
      await firstRequest;
      await secondRequest;
    });
    expect(addFavoriteLocker).toHaveBeenCalledTimes(2);
  });

  it("캐시 취소를 기다리던 앞 계정의 flush 가 새 계정의 대기 변경을 지우지 않는다", async () => {
    const queryClient = createQueryClient();
    vi.mocked(addFavoriteLocker).mockResolvedValue(undefined);
    let resolveCancel: () => void = () => undefined;
    const cancelSpy = vi
      .spyOn(queryClient, "cancelQueries")
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveCancel = () => resolve();
          }),
      );
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.toggle(9, true, false);
    });
    let flushRequest: Promise<{ hadChanges: boolean }> | undefined;
    act(() => {
      flushRequest = result.current.flush();
    });
    await vi.waitFor(() => expect(cancelSpy).toHaveBeenCalled());

    act(() => {
      useAuthStore.setState({
        accessToken: "other-token",
        userId: 2,
        isAuthenticated: true,
      });
    });
    act(() => {
      result.current.toggle(9, true, false);
    });

    await act(async () => {
      resolveCancel();
      await flushRequest;
    });

    expect(result.current.pending.get(9)).toBe(true);
  });

  it("상세 handler는 displayed 값이 아니라 active query server snapshot으로 diff를 계산한다", async () => {
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.toggle(9, false, true);
    });

    await act(async () => {
      await result.current.handleDetailFavoriteChange(
        createLockerDetail({ isFavorite: false }),
        true,
        true,
      );
    });

    expect(result.current.pending.has(9)).toBe(false);
    expect(addFavoriteLocker).not.toHaveBeenCalled();
    expect(removeFavoriteLocker).not.toHaveBeenCalled();
  });

  it("상세 즐겨찾기를 누르면 API를 즉시 호출하고 핀 캐시를 갱신한다", async () => {
    const queryClient = createQueryClient();
    const lockerPinsQueryKey = [LOCKER_PINS_QUERY_KEY, "viewport", 1];
    queryClient.setQueryData(lockerPinsQueryKey, [createLockerPin()]);
    vi.mocked(addFavoriteLocker).mockResolvedValue(undefined);
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });

    expect(addFavoriteLocker).toHaveBeenCalledWith(9);
    expect(
      queryClient.getQueryData<LockerPinItemResponse[]>(lockerPinsQueryKey),
    ).toEqual([expect.objectContaining({ lockerId: 9, isFavorite: true })]);
    expect(result.current.pending.has(9)).toBe(false);
  });

  it("상세 즐겨찾기 요청 중 시트를 닫아도 API를 중복 호출하지 않는다", async () => {
    const queryClient = createQueryClient();
    let resolveRequest: () => void = () => undefined;
    vi.mocked(addFavoriteLocker).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveRequest = () => resolve();
        }),
    );
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });
    let detailRequest: Promise<void> | undefined;
    let isFlushSettled = false;

    act(() => {
      detailRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));

    const flushRequest = result.current.flush().then((flushResult) => {
      isFlushSettled = true;
      return flushResult;
    });
    await Promise.resolve();

    expect(isFlushSettled).toBe(false);
    expect(addFavoriteLocker).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest();
      await detailRequest;
      expect(await flushRequest).toEqual({ hadChanges: true });
    });
  });

  it("같은 보관함의 상세 즐겨찾기 요청을 순서대로 전송한다", async () => {
    const queryClient = createQueryClient();
    let resolveAddRequest: () => void = () => undefined;
    vi.mocked(addFavoriteLocker).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAddRequest = () => resolve();
        }),
    );
    vi.mocked(removeFavoriteLocker).mockResolvedValue(undefined);
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    let addRequest: Promise<void> | undefined;
    let removeRequest: Promise<void> | undefined;
    act(() => {
      addRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));

    act(() => {
      removeRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail({ isFavorite: true }),
        false,
        true,
      );
    });
    await Promise.resolve();

    expect(removeFavoriteLocker).not.toHaveBeenCalled();

    await act(async () => {
      resolveAddRequest();
      await addRequest;
      await removeRequest;
    });

    expect(removeFavoriteLocker).toHaveBeenCalledTimes(1);
  });

  it("오래된 요청 실패가 최신 즐겨찾기 선택을 롤백하지 않는다", async () => {
    const queryClient = createQueryClient();
    const lockerPinsQueryKey = [LOCKER_PINS_QUERY_KEY, "viewport", 1];
    queryClient.setQueryData(lockerPinsQueryKey, [createLockerPin()]);
    let rejectFirstAdd: (reason?: unknown) => void = () => undefined;
    let resolveLatestAdd: () => void = () => undefined;
    vi.mocked(addFavoriteLocker)
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirstAdd = reject;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveLatestAdd = () => resolve();
          }),
      );
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    let firstAddRequest: Promise<void> | undefined;
    let removeRequest: Promise<void> | undefined;
    let latestAddRequest: Promise<void> | undefined;
    act(() => {
      firstAddRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(1));

    act(() => {
      removeRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail({ isFavorite: true }),
        false,
        true,
      );
      latestAddRequest = result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });

    await act(async () => {
      rejectFirstAdd(new Error("stale request failed"));
      await firstAddRequest;
    });
    await vi.waitFor(() => expect(addFavoriteLocker).toHaveBeenCalledTimes(2));

    expect(
      queryClient.getQueryData<LockerPinItemResponse[]>(lockerPinsQueryKey),
    ).toEqual([expect.objectContaining({ lockerId: 9, isFavorite: true })]);

    await act(async () => {
      resolveLatestAdd();
      await removeRequest;
      await latestAddRequest;
    });
  });

  it("상세 즐겨찾기 API가 실패하면 핀 캐시를 서버 상태로 되돌린다", async () => {
    const queryClient = createQueryClient();
    const lockerPinsQueryKey = [LOCKER_PINS_QUERY_KEY, "viewport", 1];
    queryClient.setQueryData(lockerPinsQueryKey, [createLockerPin()]);
    vi.mocked(addFavoriteLocker).mockRejectedValue(new Error("request failed"));
    const { result } = renderHook(() => useFavoriteLockerSession(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.handleDetailFavoriteChange(
        createLockerDetail(),
        true,
        false,
      );
    });

    expect(
      queryClient.getQueryData<LockerPinItemResponse[]>(lockerPinsQueryKey),
    ).toEqual([expect.objectContaining({ lockerId: 9, isFavorite: false })]);
    expect(result.current.pending.has(9)).toBe(false);
  });
});

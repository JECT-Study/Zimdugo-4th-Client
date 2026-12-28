// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LockerRealtimeStatusCard } from "#/entities/locker/ui/realtime-availability";
import { patchFavoriteInQueryCaches } from "#/features/search/lib/patch-favorite-query-cache";
import type { LockerDetailRaw } from "#/shared/api/lockers";
import { getAuthQueryCacheScope } from "#/shared/lib/auth-query-cache-scope";
import { setTestLanguage } from "#/shared/test/language-runtime";
import { useLockerDetail } from "./useLockerDetail";

const getLockerDetail = vi.hoisted(() => vi.fn());

vi.mock("#/shared/api/lockers", () => ({ getLockerDetail }));

const PARAMS = { lockerId: 9, lat: 37.5, lng: 127 };
const MINUTE_MS = 60_000;
/** 서버가 응답을 만든 실제 시각. 기기 시계는 테스트마다 다르게 둔다. */
const SERVER_NOW_MS = Date.parse("2026-12-27T14:00:00+09:00");

const createRaw = (secondsUntilStale: number): LockerDetailRaw => ({
  lockerId: 9,
  lockerName: "강남역 4번 출구",
  roadAddress: "서울특별시 강남구 강남대로 396",
  lockerType: "SUBWAY_STATION",
  latitude: 37.5,
  longitude: 127,
  distanceMeters: 100,
  isFavorite: false,
  realtimeAvailability: {
    isAvailable: true,
    smallAvailableCount: 12,
    mediumAvailableCount: 4,
    largeAvailableCount: 1,
    fetchedAt: "2026-12-27T14:00:00.013473",
    oldestFetchedAt: "2026-12-27T14:00:00.013473",
    secondsUntilStale,
  },
});

function DetailAvailability() {
  const { data } = useLockerDetail(PARAMS);

  if (!data?.realtimeAvailability) return null;

  return (
    <>
      <span>{data.isFavorite ? "즐겨찾기함" : "즐겨찾기 안 함"}</span>
      <LockerRealtimeStatusCard availability={data.realtimeAvailability} />
    </>
  );
}

const renderDetail = async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <DetailAvailability />
    </QueryClientProvider>,
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
  return queryClient;
};

const passTime = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

const queryFreshCard = () =>
  screen.queryByRole("region", { name: "실시간 이용 가능" });
const queryStaleCard = () =>
  screen.queryByRole("region", { name: "남은 칸 확인 필요" });

describe("useLockerDetail 로 받은 실시간 수량", () => {
  beforeEach(() => {
    setTestLanguage("ko");
    vi.useFakeTimers();
    getLockerDetail.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each([
    ["맞을 때", 0],
    ["세 시간 느릴 때", -180 * MINUTE_MS],
    ["세 시간 빠를 때", 180 * MINUTE_MS],
  ])(
    "기기 시계가 %s 남은 시간이 지나야 확인 필요로 바뀐다",
    async (_name, clockErrorMs) => {
      vi.setSystemTime(SERVER_NOW_MS + clockErrorMs);
      getLockerDetail.mockResolvedValue(createRaw(840));
      await renderDetail();

      await passTime(13 * MINUTE_MS);
      expect(queryFreshCard()).toBeTruthy();

      await passTime(MINUTE_MS);
      expect(queryFreshCard()).toBeNull();
      expect(queryStaleCard()).toBeTruthy();
    },
  );

  it("받을 때 이미 오래된 수량은 기기 시계가 느려도 확인 필요로 보인다", async () => {
    vi.setSystemTime(SERVER_NOW_MS - 180 * MINUTE_MS);
    getLockerDetail.mockResolvedValue(createRaw(0));
    await renderDetail();

    expect(queryStaleCard()).toBeTruthy();
  });

  it("받은 뒤 기기 시계가 받은 때보다 앞으로 돌아가면 확인 필요로 보인다", async () => {
    vi.setSystemTime(SERVER_NOW_MS);
    getLockerDetail.mockResolvedValue(createRaw(840));
    await renderDetail();
    expect(queryFreshCard()).toBeTruthy();

    vi.setSystemTime(SERVER_NOW_MS - 60 * MINUTE_MS);
    await passTime(MINUTE_MS);

    expect(queryStaleCard()).toBeTruthy();
  });

  it("즐겨찾기로 캐시를 고쳐 써도 오래된 수량이 새 값으로 돌아가지 않는다", async () => {
    vi.setSystemTime(SERVER_NOW_MS);
    getLockerDetail.mockResolvedValue(createRaw(840));
    const queryClient = await renderDetail();
    await passTime(14 * MINUTE_MS);
    expect(queryStaleCard()).toBeTruthy();

    await act(async () => {
      patchFavoriteInQueryCaches(
        queryClient,
        PARAMS.lockerId,
        true,
        getAuthQueryCacheScope(false, null),
      );
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByText("즐겨찾기함")).toBeTruthy();
    expect(queryStaleCard()).toBeTruthy();
    expect(queryFreshCard()).toBeNull();
  });

  it("다시 받은 응답의 남은 시간으로 새로 판단한다", async () => {
    vi.setSystemTime(SERVER_NOW_MS);
    getLockerDetail.mockResolvedValue(createRaw(840));
    const queryClient = await renderDetail();
    await passTime(14 * MINUTE_MS);
    expect(queryStaleCard()).toBeTruthy();

    await act(async () => {
      await queryClient.refetchQueries();
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(queryFreshCard()).toBeTruthy();
  });
});

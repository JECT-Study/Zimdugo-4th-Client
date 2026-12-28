import { setLanguageTag } from "@repo/i18n";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LockerRealtimeStatusCard } from "./LockerRealtimeStatusCard";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("LockerRealtimeStatusCard", () => {
  beforeEach(() => {
    setLanguageTag("ko");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-14T14:20:00+09:00"));
  });

  it("사이즈별 잔여 수량과 실시간 이용 가능 상태를 표시한다", () => {
    render(
      <LockerRealtimeStatusCard
        availability={{
          isAvailable: true,
          smallAvailableCount: 4,
          mediumAvailableCount: 2,
          largeAvailableCount: 0,
          fetchedAt: "2026-08-14T14:19:47+09:00",
        }}
      />,
    );

    expect(
      screen.getByRole("region", { name: "실시간 이용 가능" }),
    ).toBeTruthy();
    expect(screen.getByText("방금 업데이트")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("마감")).toBeTruthy();
  });

  it("열어 둔 채 시간이 지나면 갱신 라벨이 따라 바뀐다", async () => {
    render(
      <LockerRealtimeStatusCard
        availability={{
          isAvailable: true,
          smallAvailableCount: 4,
          mediumAvailableCount: 2,
          largeAvailableCount: 0,
          fetchedAt: "2026-08-14T14:19:47+09:00",
        }}
      />,
    );

    expect(screen.getByText("방금 업데이트")).toBeTruthy();

    // 다른 상태 변화 없이 시간만 흐른 상황. 가짜 타이머를 진행시키면 시계도 함께 간다.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4 * 60_000);
    });

    // 14:20:00 에서 4분 -> 14:24:00, fetchedAt(14:19:47) 과의 차는 4분 13초.
    expect(screen.queryByText("방금 업데이트")).toBeNull();
    expect(screen.getByText("4분 전 업데이트")).toBeTruthy();
  });

  describe("오래된 수량", () => {
    const NOW_MS = Date.parse("2026-08-14T14:20:00+09:00");
    const MINUTE_MS = 60_000;
    const AVAILABILITY = {
      isAvailable: true,
      smallAvailableCount: 4,
      mediumAvailableCount: 2,
      largeAvailableCount: 0,
      fetchedAt: "2026-08-14T14:19:47.013473",
      oldestFetchedAt: "2026-08-14T12:05:10.482911",
      secondsUntilStale: 0,
    };

    it("기준을 넘긴 수량은 숫자와 마감 대신 확인 필요로 보인다", () => {
      const { container } = render(
        <LockerRealtimeStatusCard
          availability={{ ...AVAILABILITY, staleAt: NOW_MS }}
        />,
      );

      expect(
        screen.getByRole("region", { name: "남은 칸 확인 필요" }),
      ).toBeTruthy();
      expect(screen.queryByText("실시간 이용 가능")).toBeNull();
      expect(screen.queryByText("4")).toBeNull();
      expect(screen.queryByText("2")).toBeNull();
      expect(screen.queryByText("마감")).toBeNull();
      // 라이브 점은 지금 값이라는 표시다.
      expect(container.querySelector("img")).toBeNull();
      // 크기마다 화면에는 "-", 스크린 리더에는 확인 필요로 전한다.
      expect(screen.getAllByText("-")).toHaveLength(3);
      // 제목 하나와 크기마다 하나.
      expect(screen.getAllByText("확인 필요")).toHaveLength(4);
    });

    it("오래된 수량의 갱신 시각은 가장 오래된 수집 시각을 기기 시계와 상관없이 적는다", () => {
      // 기기 시계가 세 시간 느리면 상대 시간은 "방금 업데이트" 가 된다.
      const slowNowMs = NOW_MS - 180 * MINUTE_MS;
      vi.setSystemTime(slowNowMs);

      render(
        <LockerRealtimeStatusCard
          availability={{ ...AVAILABILITY, staleAt: slowNowMs }}
        />,
      );

      expect(screen.getByText("최근 업데이트 2026-08-14 12:05")).toBeTruthy();
      expect(screen.queryByText("방금 업데이트")).toBeNull();
    });

    it("기준 안의 수량은 숫자와 실시간 이용 가능 상태로 보인다", () => {
      const { container } = render(
        <LockerRealtimeStatusCard
          availability={{
            ...AVAILABILITY,
            oldestFetchedAt: "2026-08-14T14:15:00+09:00",
            secondsUntilStale: 600,
            staleAt: NOW_MS + 10 * MINUTE_MS,
          }}
        />,
      );

      expect(
        screen.getByRole("region", { name: "실시간 이용 가능" }),
      ).toBeTruthy();
      expect(screen.getByText("4")).toBeTruthy();
      expect(screen.getByText("마감")).toBeTruthy();
      expect(container.querySelector("img")).toBeTruthy();
      // 칸마다 수집 시각이 다르면 가장 오래된 쪽을 적는다.
      expect(screen.getByText("5분 전 업데이트")).toBeTruthy();
      expect(screen.queryByText("확인 필요")).toBeNull();
    });

    it("서버가 남은 시간을 주지 않으면 오래된 시각이어도 지금처럼 보인다", () => {
      render(
        <LockerRealtimeStatusCard
          availability={{
            isAvailable: true,
            smallAvailableCount: 4,
            mediumAvailableCount: 2,
            largeAvailableCount: 0,
            fetchedAt: "2026-08-14T12:20:00+09:00",
          }}
        />,
      );

      expect(
        screen.getByRole("region", { name: "실시간 이용 가능" }),
      ).toBeTruthy();
      expect(screen.getByText("4")).toBeTruthy();
      expect(screen.getByText("마감")).toBeTruthy();
      expect(screen.getByText("2시간 전 업데이트")).toBeTruthy();
    });

    it("열어 둔 채 기준을 넘기면 확인 필요로 바뀐다", async () => {
      render(
        <LockerRealtimeStatusCard
          availability={{
            ...AVAILABILITY,
            secondsUntilStale: 180,
            staleAt: NOW_MS + 3 * MINUTE_MS,
          }}
        />,
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2 * MINUTE_MS);
      });
      expect(screen.getByText("4")).toBeTruthy();
      expect(screen.queryByText("확인 필요")).toBeNull();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(MINUTE_MS);
      });
      expect(
        screen.getByRole("region", { name: "남은 칸 확인 필요" }),
      ).toBeTruthy();
      expect(screen.queryByText("4")).toBeNull();
    });

    it("안내 영역에는 제목만 두어 상태가 바뀔 때만 글자가 바뀐다", async () => {
      render(
        <LockerRealtimeStatusCard
          availability={{
            ...AVAILABILITY,
            oldestFetchedAt: "2026-08-14T14:19:47+09:00",
            secondsUntilStale: 180,
            staleAt: NOW_MS + 3 * MINUTE_MS,
          }}
        />,
      );
      const announcement = screen.getByText("실시간 이용 가능");
      expect(announcement.getAttribute("aria-live")).toBe("polite");
      const handleTextChange = vi.fn();
      const observer = new MutationObserver(handleTextChange);
      observer.observe(announcement, {
        characterData: true,
        childList: true,
        subtree: true,
      });

      // 갱신 문구는 분마다 바뀌지만 안내 영역 밖이라 읽히지 않는다.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2 * MINUTE_MS);
      });
      expect(screen.getByText("2분 전 업데이트")).toBeTruthy();
      expect(handleTextChange).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(MINUTE_MS);
      });
      // 영역이 새로 생기면 읽히지 않을 수 있어, 같은 요소의 글자가 바뀌어야 한다.
      expect(announcement.isConnected).toBe(true);
      expect(announcement.textContent).toBe("확인 필요");
      expect(handleTextChange).toHaveBeenCalledTimes(1);
      observer.disconnect();
    });
  });
});

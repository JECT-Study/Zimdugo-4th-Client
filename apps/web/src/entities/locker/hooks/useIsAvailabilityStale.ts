import type { LockerRealtimeAvailability } from "#/entities/locker/model/locker-detail";
import { useMinuteNow } from "#/shared/hooks/useMinuteNow";

/**
 * 실시간 수량이 오래돼 새 값처럼 보이면 안 되는지. 화면을 열어 둔 채 기준을 넘겨도 바뀐다.
 *
 * 서버가 남은 시간을 주지 않으면 판단할 수 없으므로 오래되지 않은 것으로 본다.
 */
export const useIsAvailabilityStale = (
  availability: LockerRealtimeAvailability | null | undefined,
): boolean => {
  const now = useMinuteNow();

  if (availability?.staleAt === undefined) return false;

  // 지금이 받은 때보다 앞서면 그사이 기기 시계가 뒤로 바뀌어 흐른 시간을 알 수 없다.
  const receivedAt =
    availability.staleAt - (availability.secondsUntilStale ?? 0) * 1000;

  return now >= availability.staleAt || now < receivedAt;
};

import type { LockerRealtimeAvailability } from "#/entities/locker/model/locker-detail";
import { useMinuteTick } from "#/shared/hooks/useMinuteTick";

/**
 * 실시간 수량이 오래돼 새 값처럼 보이면 안 되는지. 화면을 열어 둔 채 기준을 넘겨도 바뀐다.
 *
 * 서버가 남은 시간을 주지 않으면 판단할 수 없으므로 오래되지 않은 것으로 본다.
 */
export const useIsAvailabilityStale = (
  availability: LockerRealtimeAvailability | null | undefined,
): boolean => {
  useMinuteTick();

  return (
    availability?.staleAt !== undefined && Date.now() >= availability.staleAt
  );
};

import { m } from "@repo/i18n";
import { useIsAvailabilityStale } from "#/entities/locker/hooks/useIsAvailabilityStale";
import type { LockerRealtimeAvailability } from "#/entities/locker/model/locker-detail";
import { useMinuteNow } from "#/shared/hooks/useMinuteNow";
import {
  formatLastUpdatedLabel,
  formatUpdatedLabel,
} from "#/shared/lib/format-updated-label";
import {
  card,
  cardVariant,
  liveIndicator,
  sizeItem,
  sizeItemState,
  sizeLabel,
  sizeList,
  sizeValue,
  statusHeader,
  statusHeaderStale,
  statusLabel,
  statusLabelStale,
  updatedLabel,
  visuallyHidden,
} from "./LockerRealtimeStatusCard.css";
import liveIndicatorUrl from "./live-indicator.svg";

type LockerRealtimeStatusCardVariant = "floating" | "inline";

export interface LockerRealtimeStatusCardProps {
  availability: LockerRealtimeAvailability;
  className?: string;
  variant?: LockerRealtimeStatusCardVariant;
}

/**
 * 크기별 남은 칸을 보여 주는 카드.
 *
 * 오래된 수량은 "확인 필요" 로 바꾸고 숫자와 "마감" 을 모두 감춘다. 흐리게 남겨도
 * 지금 값으로 읽히고, 지난 "마감" 은 빈 칸이 생긴 보관함을 지나치게 한다.
 */
export function LockerRealtimeStatusCard({
  availability,
  className,
  variant = "floating",
}: LockerRealtimeStatusCardProps) {
  // 분마다 다시 그려, 시트를 열어 둔 채로도 "방금" -> "n분 전" 과 오래됨 경계를 넘어간다.
  const now = useMinuteNow();
  const isStale = useIsAvailabilityStale(availability);
  const checkLabel = m.locker_detail_realtime_check();
  const statusText = isStale ? checkLabel : m.locker_detail_realtime_status();
  // 칸마다 수집 시각이 다르다. 모든 수량에 맞는 말이 되도록 가장 오래된 쪽을 적는다.
  const updatedAt = availability.oldestFetchedAt ?? availability.fetchedAt;
  // 상대 시간은 기기 시계로 재서 시계가 느리면 "방금" 이 된다. 오래된 값에는 시각을 적는다.
  const updatedText = isStale
    ? formatLastUpdatedLabel(updatedAt)
    : formatUpdatedLabel(updatedAt, new Date(now));
  const closedLabel = m.locker_detail_realtime_full();
  const items = [
    {
      label: m.search_filter_size_small(),
      availableCount: availability.smallAvailableCount,
    },
    {
      label: m.search_filter_size_medium(),
      availableCount: availability.mediumAvailableCount,
    },
    {
      label: m.search_filter_size_large(),
      availableCount: availability.largeAvailableCount,
    },
  ];

  return (
    <section
      className={[card, cardVariant[variant], className]
        .filter(Boolean)
        .join(" ")}
      aria-label={isStale ? m.locker_detail_realtime_check_aria() : statusText}
    >
      <div
        className={[statusHeader, isStale ? statusHeaderStale : ""]
          .filter(Boolean)
          .join(" ")}
      >
        {isStale ? null : (
          <img
            src={liveIndicatorUrl}
            alt=""
            className={liveIndicator}
            aria-hidden="true"
          />
        )}
        {/*
          카드를 연 채 오래된 수량으로 바뀌면 스크린 리더에 알린다. 분마다 바뀌는 갱신
          문구는 되풀이해 읽히지 않도록 이 영역 밖에 둔다. status 역할(output)은 카드가
          처음 뜰 때도 읽는 화면 낭독기가 많아 쓰지 않는다.
        */}
        <span
          aria-live="polite"
          className={[statusLabel, isStale ? statusLabelStale : ""]
            .filter(Boolean)
            .join(" ")}
        >
          {statusText}
        </span>
        <span className={updatedLabel}>{updatedText}</span>
      </div>

      <div className={sizeList}>
        {items.map((item) => {
          const isClosed = item.availableCount <= 0;

          return (
            <span
              key={item.label}
              className={[
                sizeItem,
                sizeItemState[isStale || isClosed ? "closed" : "available"],
              ].join(" ")}
            >
              <span className={sizeLabel}>{item.label}</span>
              <span className={sizeValue}>
                {isStale ? (
                  <>
                    <span aria-hidden="true">-</span>
                    <span className={visuallyHidden}>{checkLabel}</span>
                  </>
                ) : isClosed ? (
                  closedLabel
                ) : (
                  item.availableCount
                )}
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

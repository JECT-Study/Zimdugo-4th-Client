interface LockerOperatingHours {
  open: string;
  close: string;
}

export interface LockerRealtimeAvailability {
  isAvailable: boolean;
  smallAvailableCount: number;
  mediumAvailableCount: number;
  largeAvailableCount: number;
  fetchedAt: string;
  oldestFetchedAt?: string;
  secondsUntilStale?: number;
  /**
   * 수량이 오래된 값이 되는 때(기기 시계, ms). 응답을 받은 때에 남은 시간을 더한 값이다.
   *
   * 받은 때와 견주는 때가 같은 기기 시계라 시계가 틀려도 결과가 같다. 쿼리의
   * dataUpdatedAt 은 즐겨찾기로 캐시를 고쳐 쓸 때마다 지금으로 바뀌어 쓰지 않는다.
   */
  staleAt?: number;
}

export interface LockerSummaryItem {
  itemType: "LOCKER";
  lockerId: number;
  title: string;
  distanceLabel: string;
  address: string;
  categoryLabel: string;
  updatedLabel: string;
  latitude?: number;
  longitude?: number;
  distanceMeters?: number;
  updatedAt?: string;
  minPrice?: number;
  operatingHours?: LockerOperatingHours | null;
  searchKeywords?: string[];
  isOpen?: boolean;
  isFavorite?: boolean;
}

export interface LockerDetailItem extends LockerSummaryItem {
  /** 보관함이 속한 장소(역 출구·건물 등). 검색 노출 문구에 지역명으로 쓴다. */
  placeName?: string;
  maxPrice?: number;
  operatingHoursLabel?: string;
  floorLabel?: string;
  priceLabel?: string;
  sizeLabel?: string;
  detailHelpText?: string;
  /** @deprecated 상세 화면에서 vote 기능 노출을 중단했다. 롤백 호환용으로만 유지한다. */
  accurateCount?: number;
  /** @deprecated 상세 화면에서 vote 기능 노출을 중단했다. 롤백 호환용으로만 유지한다. */
  inaccurateCount?: number;
  /** @deprecated 상세 화면에서 vote 기능 노출을 중단했다. 롤백 호환용으로만 유지한다. */
  isAccurateVoted?: boolean;
  /** @deprecated 상세 화면에서 vote 기능 노출을 중단했다. 롤백 호환용으로만 유지한다. */
  isInaccurateVoted?: boolean;
  lastUpdatedLabel?: string;
  images?: string[];
  realtimeAvailability?: LockerRealtimeAvailability | null;
}

export type LockerDetailLoadState = "ready" | "loading" | "error";

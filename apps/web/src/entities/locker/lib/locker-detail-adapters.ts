import type { LockerDetailItem } from "#/entities/locker/model/locker-detail";
import type { LockerDetailRaw } from "#/shared/api/lockers";
import { formatDistanceMeters } from "#/shared/lib/format-distance-meters";
import {
  formatLastUpdatedLabel,
  formatUpdatedLabel,
} from "#/shared/lib/format-updated-label";
import {
  formatLockerFloorLabel,
  formatLockerOperatingHoursLabel,
  formatLockerPriceLabel,
  formatLockerSizeTypesLabel,
} from "#/shared/lib/locker-detail-labels";
import { getLockerTypeLabel } from "#/shared/lib/locker-type-label";

const formatOperatingHoursLabel = (raw: LockerDetailRaw): string => {
  if (raw.startTime && raw.endTime) {
    return formatLockerOperatingHoursLabel(raw.startTime, raw.endTime);
  }

  if (raw.operatingHours) {
    return formatLockerOperatingHoursLabel(
      raw.operatingHours.open,
      raw.operatingHours.close,
    );
  }

  return formatLockerOperatingHoursLabel();
};

const toOperatingHours = (
  raw: LockerDetailRaw,
): LockerDetailItem["operatingHours"] => {
  if (raw.startTime && raw.endTime) {
    return { open: raw.startTime, close: raw.endTime };
  }
  return raw.operatingHours ?? null;
};

/** 서버 순서를 그대로 두고 빈 문자열과 중복만 걷어낸다. */
const normalizeImageUrls = (imageUrls: string[] | undefined): string[] => {
  if (!imageUrls) {
    return [];
  }

  const seen = new Set<string>();

  return imageUrls.reduce<string[]>((acc, imageUrl) => {
    const trimmed = imageUrl?.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      acc.push(trimmed);
    }

    return acc;
  }, []);
};

const toRealtimeAvailability = (
  availability: LockerDetailRaw["realtimeAvailability"],
  receivedAt: number | undefined,
): LockerDetailItem["realtimeAvailability"] => {
  if (receivedAt === undefined || availability?.secondsUntilStale == null) {
    return availability;
  }

  return {
    ...availability,
    staleAt: receivedAt + availability.secondsUntilStale * 1000,
  };
};

/**
 * @param receivedAt 이 기기가 응답을 받은 때(ms). 서버 로더처럼 화면을 그리는 기기가
 * 받은 응답이 아니면 넘기지 않는다.
 */
export const toLockerDetailItem = (
  raw: LockerDetailRaw,
  receivedAt?: number,
): LockerDetailItem => ({
  itemType: "LOCKER",
  lockerId: raw.lockerId,
  title: raw.lockerName,
  address: raw.roadAddress,
  latitude: raw.latitude,
  longitude: raw.longitude,
  categoryLabel: getLockerTypeLabel(raw.lockerType),
  updatedLabel: formatUpdatedLabel(raw.updatedAt),
  distanceLabel: formatDistanceMeters(raw.distanceMeters),
  distanceMeters: raw.distanceMeters,
  updatedAt: raw.updatedAt,
  minPrice: raw.minPrice,
  maxPrice: raw.maxPrice,
  placeName: raw.placeName || undefined,
  operatingHours: toOperatingHours(raw),
  isFavorite: raw.isFavorite,
  operatingHoursLabel: formatOperatingHoursLabel(raw),
  floorLabel: formatLockerFloorLabel(
    raw.floor,
    raw.groundLevelType,
    raw.floorLabel,
  ),
  priceLabel: formatLockerPriceLabel(raw.minPrice, raw.maxPrice),
  sizeLabel:
    raw.lockerSizes && raw.lockerSizes.length > 0
      ? formatLockerSizeTypesLabel(raw.lockerSizes)
      : raw.sizeLabel,
  images: normalizeImageUrls(raw.imageUrls),
  detailHelpText: raw.detailInfo ?? raw.detailHelpText,
  accurateCount: raw.accurateVoteCount ?? raw.accurateCount,
  inaccurateCount: raw.inaccurateVoteCount ?? raw.inaccurateCount,
  isAccurateVoted: raw.isAccurateVoted ?? false,
  isInaccurateVoted: raw.isInaccurateVoted ?? false,
  lastUpdatedLabel: formatLastUpdatedLabel(raw.updatedAt) || undefined,
  realtimeAvailability: toRealtimeAvailability(
    raw.realtimeAvailability,
    receivedAt,
  ),
});

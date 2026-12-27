import { useQuery } from "@tanstack/react-query";
import { toLockerDetailItem } from "#/entities/locker/lib/locker-detail-adapters";
import {
  type GetLockerDetailParams,
  getLockerDetail,
} from "#/shared/api/lockers";
import { getAuthQueryCacheScope } from "#/shared/lib/auth-query-cache-scope";
import { useAuthStore } from "#/shared/store/authStore";

export const LOCKER_DETAIL_QUERY_KEY = "lockerDetail";

export function useLockerDetail(params: GetLockerDetailParams | null) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.userId);
  const authScope = getAuthQueryCacheScope(isAuthenticated, userId);

  return useQuery({
    queryKey: [
      LOCKER_DETAIL_QUERY_KEY,
      params?.lockerId,
      params?.lat,
      params?.lng,
      authScope,
    ],
    queryFn: ({ signal }) => {
      if (!params) {
        throw new Error("Locker detail params are required.");
      }

      return getLockerDetail({ ...params, signal }).then((raw) =>
        toLockerDetailItem(raw, Date.now()),
      );
    },
    enabled: params != null,
  });
}

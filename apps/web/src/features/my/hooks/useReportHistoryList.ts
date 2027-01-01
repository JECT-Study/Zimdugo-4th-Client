import { useInfiniteQuery } from "@tanstack/react-query";
import { getMyLockerReportHistory } from "#/shared/api/my-page";
import { getAuthQueryCacheScope } from "#/shared/lib/auth-query-cache-scope";
import { useAuthStore } from "#/shared/store/authStore";
import {
  MY_HISTORY_LIST_STALE_TIME_MS,
  MY_REPORT_LIST_GC_TIME_MS,
} from "../lib/my-list-query-options";
import { getMyListPageSize } from "../lib/pagination-helpers";
import { useMyListLocation } from "./useMyListLocation";

export const REPORT_HISTORY_LIST_QUERY_KEY = "report-history-list";

export function useReportHistoryList() {
  const { data: location } = useMyListLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.userId);
  const authScope = getAuthQueryCacheScope(isAuthenticated, userId);

  return useInfiniteQuery({
    queryKey: [
      REPORT_HISTORY_LIST_QUERY_KEY,
      location?.lat,
      location?.lng,
      authScope,
    ],
    enabled: location != null && typeof authScope === "number",
    staleTime: MY_HISTORY_LIST_STALE_TIME_MS,
    gcTime: MY_REPORT_LIST_GC_TIME_MS,
    refetchOnWindowFocus: false,
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => {
      if (!location) {
        throw new Error("Report history list location is required.");
      }

      return getMyLockerReportHistory({
        lat: location.lat,
        lng: location.lng,
        page: pageParam,
        size: getMyListPageSize(pageParam),
        signal,
      });
    },
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasNext ? lastPageParam + 1 : undefined,
  });
}

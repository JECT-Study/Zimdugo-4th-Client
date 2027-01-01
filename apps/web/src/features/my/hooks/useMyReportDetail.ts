import { useQuery } from "@tanstack/react-query";
import type { ReportDetailViewerLoadState } from "#/entities/report";
import { getMyLockerReportDetail } from "#/shared/api/my-page";
import { getAuthQueryCacheScope } from "#/shared/lib/auth-query-cache-scope";
import { useAuthStore } from "#/shared/store/authStore";

const MY_REPORT_DETAIL_QUERY_KEY = "my-report-detail";

/** 내 제보 상세 한 건. 번호가 없으면 부르지 않는다. */
export function useMyReportDetail(reportId: number | null) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.userId);
  // 데스크톱은 번호가 주소에 남는다. 계정을 바꿔도 앞 사람의 상세가 보이지 않게 가른다.
  const authScope = getAuthQueryCacheScope(isAuthenticated, userId);

  const query = useQuery({
    queryKey: [MY_REPORT_DETAIL_QUERY_KEY, authScope, reportId],
    queryFn: ({ signal }) => {
      if (reportId == null) {
        throw new Error("Report id is required.");
      }

      return getMyLockerReportDetail(reportId, signal);
    },
    enabled: reportId != null && typeof authScope === "number",
  });

  const loadState: ReportDetailViewerLoadState =
    reportId == null
      ? "idle"
      : query.isPending
        ? "loading"
        : query.isError
          ? "error"
          : "ready";

  return { detail: query.data ?? null, loadState };
}

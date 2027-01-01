import { languageTag, m } from "@repo/i18n";
import { IconPencil24 } from "@repo/ui/assets/icons";
import { Button } from "@repo/ui/components/button";
import { Skeleton } from "@repo/ui/components/feedback/skeleton";
import { useCallback } from "react";
import { ReportListItem } from "#/entities/report";
import { resolveReportStatusDisplay } from "#/entities/report/lib/resolve-report-status";
import { NonSearch } from "#/entities/search";
import { useInfiniteScrollSentinel } from "#/features/my/hooks/useInfiniteScrollSentinel";
import { useReportHistoryList } from "#/features/my/hooks/useReportHistoryList";
import { formatReportListDetailText } from "#/features/my/lib/format-report-list-labels";
import { MyListErrorState } from "#/features/my/ui/MyListErrorState";
import { summaryText } from "#/features/my/ui/my-list.css.ts";
import {
  childEmpty,
  childList,
  childListItem,
  childLoadingStatus,
  childLoadMoreSlot,
  childSkeletonFavorite,
  childSkeletonItem,
  childSkeletonList,
  childSkeletonText,
} from "#/routes/-my.css.ts";
import { resolveEnglishSubVisibility } from "#/shared/i18n/english-sub-policy";
import { BASE_LOCALE, normalizeLocale } from "#/shared/i18n/locales";
import { formatUpdatedLabel } from "#/shared/lib/format-updated-label";
import { SKELETON_SURFACE_STYLE } from "#/shared/ui/skeleton-style";

const REPORT_SKELETON_ROW_KEYS = [
  "report-skeleton-1",
  "report-skeleton-2",
  "report-skeleton-3",
  "report-skeleton-4",
  "report-skeleton-5",
] as const;

interface MyReportsListProps {
  onSelectReport: (reportId: number) => void;
}

/**
 * 제보 히스토리 목록 본문. 머리와 페이지 틀, 고른 제보를 어디에 펼칠지는 부르는 쪽이
 * 정한다(모바일 /my/reports 는 바텀시트, 데스크톱 설정 모달은 같은 칸).
 */
export function MyReportsList({ onSelectReport }: MyReportsListProps) {
  const listQuery = useReportHistoryList();

  const items = listQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const totalCount = listQuery.data?.pages[0]?.totalCount ?? 0;
  const canLoadMore =
    listQuery.hasNextPage === true && !listQuery.isFetchingNextPage;

  const isInitialLoading = listQuery.isPending;
  const isError = listQuery.isError && items.length === 0;
  const isEmpty = !isInitialLoading && !isError && items.length === 0;
  const appLanguage = normalizeLocale(languageTag()) ?? BASE_LOCALE;
  const showEnglishSub = resolveEnglishSubVisibility({ appLanguage });

  const handleLoadMore = useCallback(() => {
    if (!canLoadMore) return;
    void listQuery.fetchNextPage();
  }, [canLoadMore, listQuery]);

  const sentinelRef = useInfiniteScrollSentinel({
    enabled: canLoadMore,
    onIntersect: handleLoadMore,
  });

  const handleRetry = () => {
    void listQuery.refetch();
  };

  return (
    <div aria-busy={isInitialLoading}>
      {totalCount > 0 ? (
        <p className={summaryText}>
          {m.my_report_history_total({ count: String(totalCount) })}
        </p>
      ) : null}

      {isInitialLoading ? (
        <>
          <output className={childLoadingStatus}>
            {m.my_summary_loading()}
          </output>
          <MyReportsSkeleton />
        </>
      ) : null}

      {isError ? <MyListErrorState onRetry={handleRetry} /> : null}

      {isEmpty ? (
        <div className={childEmpty}>
          <NonSearch
            icon={<IconPencil24 />}
            titleText={m.my_history_empty_title()}
            descriptionText={m.my_history_empty()}
            englishTitleText={m.my_history_empty_title_en()}
            englishDescriptionText={m.my_history_empty_en()}
            showEnglishSub={showEnglishSub}
          />
        </div>
      ) : null}

      {!isError && items.length > 0 ? (
        <section aria-label={m.my_report_history_list_aria()}>
          <ul className={childList}>
            {items.map((item) => {
              const statusDisplay = resolveReportStatusDisplay(
                item.reportStatus,
              );

              return (
                <li key={item.reportId} className={childListItem}>
                  <ReportListItem
                    titleText={item.lockerName}
                    locationLabel={item.roadAddress}
                    detailText={formatReportListDetailText(item)}
                    updatedLabel={
                      item.updatedAt ? formatUpdatedLabel(item.updatedAt) : "-"
                    }
                    status={statusDisplay?.variant}
                    statusLabel={statusDisplay?.label}
                    imageUrl={item.imageUrl}
                    onPress={() => onSelectReport(item.reportId)}
                  />
                </li>
              );
            })}
          </ul>

          {listQuery.hasNextPage ? (
            <div className={childLoadMoreSlot}>
              <Button
                variant="outline"
                intent="neutral"
                size="S"
                onPress={handleLoadMore}
                isDisabled={listQuery.isFetchingNextPage}
              >
                {m.my_report_history_load_more()}
              </Button>
            </div>
          ) : null}

          <div ref={sentinelRef} aria-hidden="true" />
        </section>
      ) : null}
    </div>
  );
}

function MyReportsSkeleton() {
  return (
    <div className={childSkeletonList} aria-hidden="true">
      {REPORT_SKELETON_ROW_KEYS.map((rowKey) => (
        <div key={rowKey} className={childSkeletonItem}>
          <Skeleton
            width={76}
            height={76}
            borderRadius={8}
            style={SKELETON_SURFACE_STYLE}
          />
          <div className={childSkeletonText}>
            <Skeleton
              width="72%"
              height={16}
              borderRadius={6}
              style={SKELETON_SURFACE_STYLE}
            />
            <Skeleton
              width="88%"
              height={12}
              borderRadius={6}
              style={SKELETON_SURFACE_STYLE}
            />
            <Skeleton
              width="54%"
              height={12}
              borderRadius={6}
              style={SKELETON_SURFACE_STYLE}
            />
          </div>
          <Skeleton
            className={childSkeletonFavorite}
            width={20}
            height={20}
            borderRadius={6}
            style={SKELETON_SURFACE_STYLE}
          />
        </div>
      ))}
    </div>
  );
}

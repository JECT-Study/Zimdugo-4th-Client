import { m } from "@repo/i18n";
import { Skeleton } from "@repo/ui/components/feedback/skeleton";
import { LockerImageReportFrame } from "#/entities/locker/ui/image-report-frame";
import type { MyLockerReportDetail } from "#/shared/api/my-page";
import { OverflowMarqueeText } from "#/shared/ui/OverflowMarqueeText";
import { SKELETON_SURFACE_STYLE } from "#/shared/ui/skeleton-style";
import { formatReportViewerInformationGroups } from "../lib/format-report-viewer-sections";
import { resolveReportStatusDisplay } from "../lib/resolve-report-status";
import {
  informationEyebrow,
  informationGroup,
  informationGroupTitle,
  informationLabel,
  informationList,
  informationLockerTitle,
  informationPhoto,
  informationRow,
  informationTitleCopy,
  informationTitleRow,
  informationValue,
  photoButton,
  photoImage,
  photoPlaceholder,
  skeletonBlock,
  skeletonContent,
  skeletonGroup,
  skeletonHeader,
  skeletonRows,
  stateMessage,
} from "./ReportDetailViewerModal.css.ts";
import { ReportStatusBadge } from "./ReportStatusBadge";

export type ReportDetailViewerLoadState =
  | "idle"
  | "loading"
  | "ready"
  | "error";

interface ReportDetailContentProps {
  /** 없으면 제목 줄을 그리지 않는다. 이름을 아직 모를 때다. */
  titleText?: string;
  detail: MyLockerReportDetail | null;
  loadState: ReportDetailViewerLoadState;
  onOpenPhoto: (imageUrl: string, triggerElement: HTMLButtonElement) => void;
}

const SKELETON_GROUP_KEYS = ["location", "locker"] as const;
const SKELETON_ROW_KEYS = ["primary", "secondary", "tertiary"] as const;

/**
 * 제보 상세 본문. 틀과 여백은 부르는 쪽이 정한다
 * (모바일 바텀시트, 데스크톱 설정 모달의 오른쪽 칸).
 */
export function ReportDetailContent({
  titleText,
  detail,
  loadState,
  onOpenPhoto,
}: ReportDetailContentProps) {
  const informationGroups =
    detail != null && loadState === "ready"
      ? formatReportViewerInformationGroups(detail)
      : [];
  const statusDisplay =
    loadState === "ready" && detail?.reportStatus != null
      ? resolveReportStatusDisplay(detail.reportStatus)
      : null;
  const detailImageUrl = detail?.imageUrl ?? null;

  return (
    <>
      {titleText ? (
        <div className={informationTitleRow} data-slot="information-title">
          <div className={informationTitleCopy}>
            <span className={informationEyebrow}>
              {m.my_report_detail_eyebrow()}
            </span>
            <h2 className={informationLockerTitle}>
              <OverflowMarqueeText text={titleText} />
            </h2>
          </div>
          {statusDisplay ? (
            <ReportStatusBadge
              status={statusDisplay.variant}
              label={statusDisplay.label}
            />
          ) : null}
        </div>
      ) : null}

      {loadState === "loading" ? <ReportDetailViewerSkeleton /> : null}
      {loadState === "error" || (loadState === "ready" && detail == null) ? (
        <p className={stateMessage}>{m.my_list_error_title()}</p>
      ) : null}

      {loadState === "ready" && detail != null ? (
        <>
          {detailImageUrl ? (
            <button
              type="button"
              className={[photoButton, informationPhoto].join(" ")}
              onClick={(event) =>
                onOpenPhoto(detailImageUrl, event.currentTarget)
              }
              aria-label={m.report_section_photo()}
            >
              <img className={photoImage} src={detailImageUrl} alt="" />
            </button>
          ) : (
            <LockerImageReportFrame
              size="half"
              className={[photoPlaceholder, informationPhoto].join(" ")}
            />
          )}

          {informationGroups.map((group) => (
            <section
              key={group.title}
              className={informationGroup}
              aria-label={group.title}
            >
              <h3 className={informationGroupTitle}>{group.title}</h3>
              <dl className={informationList}>
                {group.fields.map((field) => (
                  <div key={field.label} className={informationRow}>
                    <dt className={informationLabel}>{field.label}</dt>
                    <dd className={informationValue}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </>
      ) : null}
    </>
  );
}

function ReportDetailViewerSkeleton() {
  return (
    <output className={skeletonContent} aria-label={m.my_summary_loading()}>
      <div className={skeletonHeader}>
        <Skeleton
          className={skeletonBlock}
          height={180}
          borderRadius={8}
          style={SKELETON_SURFACE_STYLE}
        />
      </div>

      {SKELETON_GROUP_KEYS.map((groupKey) => (
        <div className={skeletonGroup} key={groupKey}>
          <Skeleton
            width={96}
            height={18}
            borderRadius={6}
            style={SKELETON_SURFACE_STYLE}
          />
          <div className={skeletonRows}>
            {SKELETON_ROW_KEYS.map((rowKey) => (
              <Skeleton
                key={rowKey}
                className={skeletonBlock}
                height={42}
                borderRadius={6}
                style={SKELETON_SURFACE_STYLE}
              />
            ))}
          </div>
        </div>
      ))}
    </output>
  );
}

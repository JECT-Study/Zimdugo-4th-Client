import type { RefObject } from "react";
import { ReportDetailContent, useReportPhotoPreview } from "#/entities/report";
import { useMyReportDetail } from "#/features/my/hooks/useMyReportDetail";
import { reportDetail } from "./DesktopSettingsModal.css.ts";

interface DesktopSettingsReportDetailPaneProps {
  reportId: number;
  /** 설정 모달 DOM. 사진 원본 보기를 이 안에 붙인다. */
  modalRef: RefObject<HTMLElement | null>;
}

/** 설정 모달 오른쪽 칸에 펼치는 제보 상세. 본문은 모바일 바텀시트와 같다. */
export function DesktopSettingsReportDetailPane({
  reportId,
  modalRef,
}: DesktopSettingsReportDetailPaneProps) {
  const { detail, loadState } = useMyReportDetail(reportId);
  const { photoPreview, handleOpenPreview } = useReportPhotoPreview(modalRef);

  return (
    <div className={reportDetail} aria-busy={loadState === "loading"}>
      <ReportDetailContent
        titleText={detail?.lockerName}
        detail={detail}
        loadState={loadState}
        onOpenPhoto={handleOpenPreview}
      />
      {photoPreview}
    </div>
  );
}

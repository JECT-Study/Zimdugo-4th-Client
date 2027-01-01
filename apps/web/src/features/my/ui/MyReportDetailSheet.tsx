import { m } from "@repo/i18n";
import { ReportDetailViewerModal } from "#/entities/report";
import { useMyReportDetail } from "#/features/my/hooks/useMyReportDetail";

interface MyReportDetailSheetProps {
  /** 없으면 닫힌 상태다. */
  reportId: number | null;
  onClose: () => void;
}

/** 모바일 제보 상세. 목록 위에 바텀시트로 띄운다. */
export function MyReportDetailSheet({
  reportId,
  onClose,
}: MyReportDetailSheetProps) {
  const { detail, loadState } = useMyReportDetail(reportId);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  return (
    <ReportDetailViewerModal
      isOpen={reportId != null}
      onOpenChange={handleOpenChange}
      titleText={detail?.lockerName ?? m.my_report_history_title()}
      detail={detail}
      loadState={loadState}
    />
  );
}

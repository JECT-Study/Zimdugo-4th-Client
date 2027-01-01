import { m } from "@repo/i18n";
import { Button } from "@repo/ui/components/button";
import { useEffect, useRef } from "react";
import { Dialog, Modal, ModalOverlay } from "react-aria-components";
import type { MyLockerReportDetail } from "#/shared/api/my-page";
import { useViewportHeight } from "#/shared/hooks/useViewportHeight";
import { DraggableBottomSheet } from "#/shared/ui/DraggableBottomSheet";
import {
  ReportDetailContent,
  type ReportDetailViewerLoadState,
} from "./ReportDetailContent";
import {
  closeButton,
  footer,
  informationBody,
  overlay,
  panel,
} from "./ReportDetailViewerModal.css.ts";
import { useReportPhotoPreview } from "./useReportPhotoPreview";

export interface ReportDetailViewerModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  titleText: string;
  detail: MyLockerReportDetail | null;
  loadState: ReportDetailViewerLoadState;
  className?: string;
}

const DEFAULT_SNAP_POINT = 52;
const COLLAPSED_BOTTOM_GAP = 24;

export function ReportDetailViewerModal({
  isOpen,
  onOpenChange,
  titleText,
  detail,
  loadState,
  className,
}: ReportDetailViewerModalProps) {
  const viewportHeight = useViewportHeight();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { photoPreview, handleOpenPreview, resetPreview } =
    useReportPhotoPreview(modalRef);
  /**
   * 시트가 사실상 닫힌 자리. 뷰포트 바닥에서 살짝 띄운다.
   *
   * 예전에는 창을 직접 읽어 effect 로 채웠다. 첫 렌더 값(760)이 실제와 달라
   * 브라우저가 그 자리로 한 번 그린 뒤 옮겨졌다. 훅은 그리기 전에 재므로
   * 그 프레임이 없다.
   */
  const collapsedSnap = Math.max(
    DEFAULT_SNAP_POINT,
    viewportHeight - COLLAPSED_BOTTOM_GAP,
  );

  const handleClose = () => {
    onOpenChange(false);
  };

  useEffect(() => {
    if (!isOpen) {
      resetPreview();
    }
  }, [isOpen, resetPreview]);

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      className={overlay}
      isDismissable
    >
      <Modal ref={modalRef} className={className}>
        <DraggableBottomSheet
          snapPoint={DEFAULT_SNAP_POINT}
          initialSnapPoint={DEFAULT_SNAP_POINT}
          minSnapPoint={DEFAULT_SNAP_POINT}
          maxSnapPoint={collapsedSnap}
          dismissSnapPoint={collapsedSnap}
          animateOnMount
          onDismiss={handleClose}
        >
          <Dialog
            className={panel}
            aria-label={m.my_report_detail_viewer_aria()}
          >
            <div className={informationBody}>
              <ReportDetailContent
                titleText={titleText}
                detail={detail}
                loadState={loadState}
                onOpenPhoto={handleOpenPreview}
              />
            </div>

            {loadState === "ready" && detail != null ? (
              <div className={footer}>
                <Button
                  className={closeButton}
                  variant="filled"
                  intent="neutral"
                  size="L"
                  onPress={handleClose}
                >
                  {m.my_report_detail_close()}
                </Button>
              </div>
            ) : null}
          </Dialog>
        </DraggableBottomSheet>
        {photoPreview}
      </Modal>
    </ModalOverlay>
  );
}

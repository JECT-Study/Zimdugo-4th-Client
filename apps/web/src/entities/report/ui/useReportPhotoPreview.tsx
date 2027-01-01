import { m } from "@repo/i18n";
import { type RefObject, useCallback, useRef, useState } from "react";
import { OriginalImagePreview } from "#/shared/ui/OriginalImagePreview";

/**
 * 제보 사진 원본 보기. 사진을 누르면 열고, 닫으면 누른 사진으로 포커스를 돌려준다.
 *
 * 모달은 바깥을 포커스·보조 기술에서 막으므로 원본 보기를 그 모달 안에 붙인다.
 */
export function useReportPhotoPreview(
  portalContainerRef: RefObject<HTMLElement | null>,
) {
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const handleOpenPreview = (
    imageUrl: string,
    triggerElement: HTMLButtonElement,
  ) => {
    triggerRef.current = triggerElement;
    setPreviewImageUrl(imageUrl);
  };

  const handleClosePreview = useCallback(() => {
    setPreviewImageUrl(null);
    triggerRef.current?.focus();
    triggerRef.current = null;
  }, []);

  const resetPreview = useCallback(() => setPreviewImageUrl(null), []);

  const photoPreview = previewImageUrl ? (
    <OriginalImagePreview
      images={[previewImageUrl]}
      alt={m.report_section_photo()}
      closeLabel={m.my_report_detail_close()}
      portalContainer={portalContainerRef.current}
      onClose={handleClosePreview}
    />
  ) : null;

  return { photoPreview, handleOpenPreview, resetPreview };
}

import { m } from "@repo/i18n";
import { Button } from "@repo/ui/components/button";
import { vars } from "@repo/ui/vars";
import { useRef } from "react";
import { useReportSectionError } from "#/features/report/model/useReportSectionError";
import { ReportSectionErrorReserve } from "./ReportSectionErrorReserve";
import { ReportSectionTitleRow } from "./ReportSectionTitleRow";
import {
  addressTextContent,
  locationSectionContent,
  locationTextButton,
  requiredMark,
  section,
} from "./report.css.ts";

interface ReportLocationSectionProps {
  address: string;
  selectedCoords: { lat: number; lng: number } | null;
  onOpenOverlay: () => void;
  onResetLocation: () => void;
  /** 옆 지도에서 바로 고르는 화면인지. 지도 열기와 초기화 버튼은 지도 쪽에 있다. */
  isMapVisible?: boolean;
  /** 옆 지도에서 위치를 다시 고르는 동안만 넘긴다. 정해 둔 위치로 되돌린다. */
  onReturnToLocation?: () => void;
  sectionServerError?: string;
  onFieldChange?: () => void;
}

export function ReportLocationSection({
  address,
  selectedCoords,
  onOpenOverlay,
  onResetLocation,
  isMapVisible = false,
  onReturnToLocation,
  sectionServerError,
  onFieldChange,
}: ReportLocationSectionProps) {
  const addressButtonRef = useRef<HTMLButtonElement>(null);
  const errorMessage = useReportSectionError(
    ["roadAddress", "latitude", "longitude"],
    sectionServerError,
  );
  const errorId = errorMessage ? "report-location-error" : undefined;
  const hasLocationValue = Boolean(address) || selectedCoords !== null;

  const handleOpenLocationOverlay = () => {
    onFieldChange?.();
    onOpenOverlay();
  };

  const handleResetLocation = () => {
    onFieldChange?.();
    onResetLocation();
  };

  const handleReturnToLocation = () => {
    onReturnToLocation?.();
    // 누른 버튼이 사라지며 포커스가 문서 본문으로 떨어지지 않게 한다.
    addressButtonRef.current?.focus();
  };

  const handleLocationButtonPress = () => {
    if (hasLocationValue) {
      handleResetLocation();
      return;
    }

    handleOpenLocationOverlay();
  };

  return (
    <section
      className={section}
      data-section="location"
      aria-describedby={errorId}
    >
      <ReportSectionTitleRow
        errorMessage={errorMessage}
        defaultErrorMessage={m.report_error_required()}
        errorId={errorId}
      >
        {m.report_section_location()}
        <span className={requiredMark}>*</span>
      </ReportSectionTitleRow>
      <div className={locationSectionContent}>
        <button
          ref={addressButtonRef}
          type="button"
          className={locationTextButton}
          onClick={handleOpenLocationOverlay}
        >
          <span
            className={addressTextContent}
            style={{
              color: address ? vars.color.text.title : vars.color.text.surface,
            }}
          >
            {address || m.report_location_select_placeholder()}
          </span>
        </button>

        {isMapVisible && onReturnToLocation && (
          <Button
            variant="filled"
            intent="neutral"
            size="L"
            onPress={handleReturnToLocation}
          >
            {m.report_location_return()}
          </Button>
        )}
        {!isMapVisible && (
          <Button
            variant="filled"
            intent="primary"
            size="L"
            onPress={handleLocationButtonPress}
          >
            {hasLocationValue
              ? m.search_filter_reset()
              : m.report_location_select_button()}
          </Button>
        )}
      </div>
      <ReportSectionErrorReserve />
      {/* 롤백용: 하단 에러 영역 — Reserve 제거 후 주석 해제
      <ReportSectionError
        id={errorId}
        message={errorMessage}
        placement="bottom"
      />
      */}
    </section>
  );
}

import { m } from "@repo/i18n";
import { IconCircleboxCheck32, IconX24 } from "@repo/ui/assets/icons";
import { Button } from "@repo/ui/components/button";
import { Header } from "@repo/ui/components/layout/header";
import { Popup } from "@repo/ui/components/popup";
import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { requireAuthenticatedRoute } from "#/features/auth/sign-in/model/require-authenticated-route";
import { REPORT_CONTENT_SCROLL_CONTAINER_ATTR } from "#/features/report/lib/scroll-to-report-section";
import {
  cardsToSizeTypes,
  sizeTypesToCards,
} from "#/features/report/lib/size-type-map";
import { useReportContentFocusScroll } from "#/features/report/lib/use-report-content-focus-scroll";
import type { LockerType } from "#/features/report/model/report-types";
import { useReportForm } from "#/features/report/model/useReportForm";
import { useReportPageReady } from "#/features/report/model/useReportPageReady";
import { LocationPickerOverlay } from "#/features/report/ui/LocationPickerOverlay";
import { ReportPageLoadingOverlay } from "#/features/report/ui/ReportPageLoadingOverlay";
import { ReportUnifiedSections } from "#/features/report/ui/ReportUnifiedSections";
import {
  bottomButtonWrapper,
  contentArea,
  nextButton,
  reportContainer,
  reportDesktopHeader,
  reportDesktopTitle,
  reportHeader,
  reportPageContent,
  stepWrapper,
  submitActionFrame,
} from "#/features/report/ui/report.css.ts";
import {
  reportBottomBarInlineFallbackStyle,
  reportContentInlineFallbackStyle,
  reportHeaderInlineFallbackStyle,
  reportPageInlineFallbackStyle,
  reportPageLoadingShellStyle,
  reportPageVisibleContentStyle,
} from "#/features/report/ui/report-page-fallback";
import { createNoIndexNoFollowHead } from "#/features/seo/model/robots-meta";
import { useIsDesktopLayout } from "#/shared/hooks/useIsDesktopLayout";
import { desktopModalIconButton } from "#/shared/ui/desktop-modal.css.ts";

const lockerTypeOptions: Array<{ label: string; value: LockerType }> = [
  { label: m.search_filter_place_museum_short(), value: "MUSEUM" },
  { label: m.search_filter_place_subway_short(), value: "SUBWAY_STATION" },
  {
    label: m.search_filter_place_department_short(),
    value: "DEPARTMENT_STORE",
  },
  {
    label: m.search_filter_place_convenience_short(),
    value: "CONVENIENCE_STORE",
  },
  { label: m.search_filter_place_public_short(), value: "PUBLIC_OFFICE" },
  { label: m.search_filter_place_private_short(), value: "PRIVATE_LOCKER" },
  { label: m.search_filter_place_train_short(), value: "TRAIN_STATION" },
  { label: m.search_filter_place_other_short(), value: "ETC" },
];

export const Route = createFileRoute("/report")({
  head: createNoIndexNoFollowHead,
  beforeLoad: requireAuthenticatedRoute,
  component: ReportPage,
});

function ReportPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const isDesktopLayout = useIsDesktopLayout();
  const [mapFocusRequestCount, setMapFocusRequestCount] = useState(0);
  /** 데스크톱에서 정한 위치를 다시 고르는 중인지. 새로 정할 때까지 기존 값은 남는다. */
  const [isRepickingLocation, setIsRepickingLocation] = useState(false);
  const [isExitPopupOpen, setIsExitPopupOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const stepWrapperRef = useRef<HTMLDivElement>(null);
  const { isPageReady, isStyleTimedOut } = useReportPageReady({
    containerRef,
    contentRef,
    bottomBarRef,
    stepWrapperRef,
  });
  useReportContentFocusScroll(contentRef, isPageReady);
  const applyFallbackStyle = isStyleTimedOut;

  const {
    form,
    sectionServerErrors,
    isAddressOverlayOpen,
    setIsAddressOverlayOpen,
    isPopupOpen,
    setIsPopupOpen,
    isPhotoErrorPopupOpen,
    setIsPhotoErrorPopupOpen,
    isSubmitErrorPopupOpen,
    isSubmitConfirmPopupOpen,
    submitErrorMessage,
    photoErrorMessage,
    isSubmitting,
    uploadedImages,
    fileInputRef,
    minPriceDisplay,
    maxPriceDisplay,
    handlers,
    validation,
  } = useReportForm();

  const { setValue, control } = form;

  const roadAddress = useWatch({ control, name: "roadAddress" }) ?? "";
  const latitude = useWatch({ control, name: "latitude" });
  const longitude = useWatch({ control, name: "longitude" });
  const isFree = useWatch({ control, name: "isFree" });
  const sizeTypes = useWatch({ control, name: "sizeTypes" }) ?? [];
  const locationConsentAgreed =
    useWatch({ control, name: "locationConsentAgreed" }) ?? false;
  const startTime = useWatch({ control, name: "startTime" }) ?? "";
  const endTime = useWatch({ control, name: "endTime" }) ?? "";
  const additionalInfo = useWatch({ control, name: "additionalInfo" }) ?? "";

  const selectedCoords =
    latitude !== null && longitude !== null
      ? { lat: latitude, lng: longitude }
      : null;

  const priceType =
    isFree === true ? "free" : isFree === false ? "paid" : "none";

  const {
    handleSubmitPress,
    handleImageClick,
    handleImageChange,
    handleImageRemove,
    setMinPriceDisplay,
    setMaxPriceDisplay,
    handlePriceTypeChange,
    clearSectionError,
    preparePrivacyPolicyNavigation,
  } = handlers;
  const shouldShowCurrentInfoSubmit =
    validation.isSubmitEnabled && !validation.areOptionalFieldsComplete;

  /** 데스크톱은 지도가 이미 옆에 있어 창을 여는 대신 그 확인 패널을 가리킨다. */
  const handleOpenLocationPicker = () => {
    if (isDesktopLayout) {
      setIsRepickingLocation(true);
      setMapFocusRequestCount((count) => count + 1);
      return;
    }

    setIsAddressOverlayOpen(true);
  };

  const handleResetLocation = () => {
    setValue("roadAddress", "", { shouldDirty: true });
    setValue("latitude", null, { shouldDirty: true });
    setValue("longitude", null, { shouldDirty: true });
    clearSectionError("location");
    setIsRepickingLocation(false);
  };

  const handleExitBack = () => {
    setIsExitPopupOpen(true);
  };

  const handleStayOnReport = () => {
    setIsExitPopupOpen(false);
  };

  /**
   * 신고 화면을 벗어난다.
   *
   * 들어올 때 쌓인 칸을 되감는다. 지정 이동으로 덮으면 그 칸이 남아, 신고를
   * 열었다 나올 때마다 같은 홈이 하나씩 늘고 뒤로가기가 화면 변화 없이 그
   * 중복을 헛돈다. 링크로 바로 들어와 되감을 자리가 없을 때만 홈으로 보낸다.
   */
  const leaveReport = () => {
    if (router.history.canGoBack()) {
      router.history.back();
      return;
    }

    navigate({ to: "/", replace: true });
  };

  const handleLeaveReport = () => {
    setIsExitPopupOpen(false);
    leaveReport();
  };

  return (
    <FormProvider {...form}>
      <div
        ref={containerRef}
        className={reportContainer}
        style={
          !isPageReady
            ? reportPageLoadingShellStyle
            : applyFallbackStyle
              ? reportPageInlineFallbackStyle
              : undefined
        }
      >
        {isSubmitting && (
          <ReportPageLoadingOverlay label={m.report_submit_loading_aria()} />
        )}

        <div
          className={reportPageContent}
          inert={isSubmitting || undefined}
          style={reportPageVisibleContentStyle}
        >
          <div
            style={
              applyFallbackStyle ? reportHeaderInlineFallbackStyle : undefined
            }
          >
            {isDesktopLayout ? (
              <header className={reportDesktopHeader}>
                <h1 className={reportDesktopTitle}>{m.report_title()}</h1>
                <button
                  type="button"
                  className={desktopModalIconButton}
                  aria-label={m.search_close_aria()}
                  onClick={handleExitBack}
                >
                  <IconX24 />
                </button>
              </header>
            ) : (
              <Header
                className={reportHeader}
                leading="back"
                onBack={handleExitBack}
                titleType="text"
                title={m.report_title()}
              />
            )}
          </div>

          <main
            ref={contentRef}
            className={contentArea}
            {...{ [REPORT_CONTENT_SCROLL_CONTAINER_ATTR]: "" }}
            style={
              applyFallbackStyle ? reportContentInlineFallbackStyle : undefined
            }
          >
            <div ref={stepWrapperRef} className={stepWrapper}>
              <ReportUnifiedSections
                address={roadAddress}
                selectedCoords={selectedCoords}
                onOpenLocationOverlay={handleOpenLocationPicker}
                isMapVisible={isDesktopLayout}
                onReturnToLocation={
                  selectedCoords !== null && isRepickingLocation
                    ? () => setIsRepickingLocation(false)
                    : undefined
                }
                onResetLocation={handleResetLocation}
                lockerTypeOptions={lockerTypeOptions}
                selectedSizes={sizeTypesToCards(sizeTypes)}
                setSelectedSizes={(cards) => {
                  setValue("sizeTypes", cardsToSizeTypes(cards), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                uploadedImages={uploadedImages}
                fileInputRef={fileInputRef}
                onImageClick={handleImageClick}
                onImageChange={handleImageChange}
                onImageRemove={handleImageRemove}
                isSubmitting={isSubmitting}
                isAgreed={locationConsentAgreed}
                setIsAgreed={(val) => {
                  setValue("locationConsentAgreed", val, {
                    shouldDirty: true,
                  });
                }}
                onPrivacyPolicyNavigate={preparePrivacyPolicyNavigation}
                priceType={priceType}
                setPriceType={handlePriceTypeChange}
                minPrice={minPriceDisplay}
                setMinPrice={setMinPriceDisplay}
                maxPrice={maxPriceDisplay}
                setMaxPrice={setMaxPriceDisplay}
                openTime={startTime}
                setOpenTime={(val) => {
                  setValue("startTime", val || null, { shouldDirty: true });
                }}
                closeTime={endTime}
                setCloseTime={(val) => {
                  setValue("endTime", val || null, { shouldDirty: true });
                }}
                additionalInfo={additionalInfo}
                setAdditionalInfo={(val) => {
                  setValue("additionalInfo", val, { shouldDirty: true });
                }}
                sectionServerErrors={sectionServerErrors}
                clearSectionError={clearSectionError}
              />
            </div>
          </main>

          <div
            ref={bottomBarRef}
            className={bottomButtonWrapper}
            style={
              applyFallbackStyle
                ? reportBottomBarInlineFallbackStyle
                : undefined
            }
          >
            <div className={submitActionFrame}>
              <Button
                className={nextButton}
                variant="filled"
                intent={shouldShowCurrentInfoSubmit ? "neutral" : "primary"}
                size="L"
                onPress={() => {
                  void handleSubmitPress();
                }}
                isDisabled={
                  isSubmitting ||
                  isSubmitConfirmPopupOpen ||
                  !validation.isSubmitEnabled
                }
                isLoading={isSubmitting}
              >
                {isSubmitting && uploadedImages.length > 0
                  ? m.report_button_submit_uploading()
                  : shouldShowCurrentInfoSubmit
                    ? m.report_submit_with_current_info()
                    : m.report_button_submit()}
              </Button>
            </div>
          </div>
        </div>

        <Popup
          isOpen={isPopupOpen}
          onOpenChange={setIsPopupOpen}
          titleText={m.report_submit_success_title()}
          icon={
            <motion.div
              initial={{
                mask: "linear-gradient(90deg, #000 0%, transparent 0%)",
              }}
              animate={{
                mask: "linear-gradient(90deg, #000 100%, transparent 100%)",
              }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
              <IconCircleboxCheck32 />
            </motion.div>
          }
          // 제출을 마친 작성 화면은 되돌아갈 지점이 아니라 지우고 나간다.
          //
          // 나가기와 달리 이 버튼은 이름으로 목적지를 약속한다. 되감으면 직전
          // 화면이 홈이 아닐 때 — 설정에서 제보 탭으로 들어온 경우처럼 — 설정이
          // 열린다. 그래서 여기서는 홈을 지정한다.
          primaryAction={{
            label: m.report_submit_success_home(),
            onPress: () => navigate({ to: "/", replace: true }),
          }}
          subAction={{
            label: m.report_submit_success_history(),
            onPress: () => {
              setIsPopupOpen(false);
              navigate({ to: "/my/reports", replace: true });
            },
          }}
        />

        <Popup
          isOpen={isSubmitErrorPopupOpen}
          onOpenChange={handlers.handleSubmitErrorPopupOpenChange}
          titleText={submitErrorMessage}
          width="wide"
          primaryAction={{
            label: m.common_confirm(),
            onPress: handlers.handleSubmitErrorPopupConfirm,
          }}
        />

        <Popup
          isOpen={isPhotoErrorPopupOpen}
          onOpenChange={setIsPhotoErrorPopupOpen}
          titleText={photoErrorMessage}
          width="wide"
          primaryAction={{
            label: m.common_confirm(),
            onPress: () => setIsPhotoErrorPopupOpen(false),
          }}
        />

        <Popup
          isOpen={isSubmitConfirmPopupOpen}
          onOpenChange={handlers.handleSubmitConfirmPopupOpenChange}
          titleText={m.report_submit_confirm_title()}
          helperText={m.report_submit_confirm_helper()}
          primaryAction={{
            label: m.common_yes(),
            onPress: () => {
              void handlers.handleConfirmSubmit();
            },
          }}
          secondaryAction={{
            label: m.common_no(),
            onPress: () => handlers.handleSubmitConfirmPopupOpenChange(false),
          }}
        />

        <Popup
          isOpen={isExitPopupOpen}
          onOpenChange={setIsExitPopupOpen}
          titleText={m.report_exit_title()}
          primaryAction={{
            label: m.common_yes(),
            onPress: handleLeaveReport,
          }}
          secondaryAction={{
            label: m.common_no(),
            onPress: handleStayOnReport,
          }}
        />

        {(isDesktopLayout || isAddressOverlayOpen) && (
          <LocationPickerOverlay
            isEmbedded={isDesktopLayout}
            isLocked={
              isDesktopLayout && selectedCoords !== null && !isRepickingLocation
            }
            onReset={isDesktopLayout ? handleResetLocation : undefined}
            focusRequestCount={mapFocusRequestCount}
            onClose={() => setIsAddressOverlayOpen(false)}
            initialCoords={selectedCoords}
            onSelect={(addr, coords) => {
              setValue("roadAddress", addr, { shouldDirty: true });
              setValue("latitude", coords.lat, { shouldDirty: true });
              setValue("longitude", coords.lng, { shouldDirty: true });
              clearSectionError("location");
              setIsAddressOverlayOpen(false);
              setIsRepickingLocation(false);
            }}
          />
        )}
      </div>
    </FormProvider>
  );
}

import { languageTag, m } from "@repo/i18n";
import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useRef } from "react";
import { useMapColorSchemePreference } from "#/entities/map";
import { MyFavoritesList } from "#/features/my/ui/MyFavoritesList";
import { MyReportsList } from "#/features/my/ui/MyReportsList";
import type { MapScreenSearchParams } from "#/features/search/model/map-screen-search";
import {
  LegalDocumentBody,
  NoticeDetailByIdBody,
  NoticeListBody,
  useNoticeById,
} from "#/features/settings/legal/ui/DocumentBodies";
import { useSettingsAccount } from "#/features/settings/model/useSettingsAccount";
import { ServiceGuideContent } from "#/features/settings/service-guide/ui/ServiceGuideContent";
import { getServiceGuideContentProps } from "#/features/settings/service-guide/ui/ServiceGuidePage";
import { LanguageSettingList } from "#/features/settings/ui/LanguageSettingList";
import {
  getMapColorSchemeLabel,
  MapColorSchemeSettingList,
} from "#/features/settings/ui/MapColorSchemeSettingList";
import { SettingsAccountPopups } from "#/features/settings/ui/SettingsAccountPopups";
import {
  readIsDesktopLayout,
  useIsDesktopLayout,
} from "#/shared/hooks/useIsDesktopLayout";
import { BASE_LOCALE } from "#/shared/i18n/locales";
import {
  type AppLanguage,
  appLanguageLabelMap,
  normalizeLanguage,
  switchAppLanguage,
} from "#/shared/store/language";
import { useLoginModalStore } from "#/shared/store/loginModalStore";
import {
  AUTH_REQUIRED_SECTIONS,
  DESKTOP_SETTINGS_SECTION,
  type DesktopSettingsSection,
  resolveMobileSettingsPath,
} from "../model/desktop-settings-section";
import { DesktopSettingsModal } from "./DesktopSettingsModal";
import { serviceGuideContent } from "./DesktopSettingsModal.css.ts";
import { DesktopSettingsProfilePane } from "./DesktopSettingsProfilePane";
import { DesktopSettingsReportDetailPane } from "./DesktopSettingsReportDetailPane";

/**
 * 이 칸이 설정 모달을 열면서 만든 칸인지 적어 두는 히스토리 표시.
 *
 * 닫을 때 이 표시가 있으면 칸을 되감는다(지도 화면이 그대로 나온다). 링크·새로고침으로
 * 들어와 표시가 없으면 되감을 칸이 없으니 주소에서 설정 값만 걷어 낸다.
 */
const SETTINGS_ENTRY_STATE_KEY = "desktopSettingsEntry";

type SearchRecord = Record<string, unknown>;

const withoutSettingsParams = ({
  settings: _settings,
  notice: _notice,
  report: _report,
  ...rest
}: SearchRecord) => rest;

const SECTION_TITLE: Record<DesktopSettingsSection, () => string> = {
  profile: m.settings_my_info,
  language: m.settings_language,
  theme: m.settings_dark_mode,
  favorites: m.my_menu_favorite,
  reports: m.my_report_history_title,
  notices: m.settings_notice,
  "service-guide": m.settings_service_guide,
  terms: m.settings_terms,
  privacy: m.settings_privacy,
};

/**
 * 지도 주소의 `?settings=…` 를 읽어 데스크톱 설정 모달을 띄운다.
 *
 * - 모달 안에서 하위 페이지를 오가는 것은 칸을 바꿔치기한다. 메뉴를 몇 번 눌러도
 *   뒤로가기 한 번이면 모달이 닫힌다.
 * - 창을 좁혀 모바일이 되면 같은 하위 페이지의 모바일 화면으로 옮긴다.
 */
export function DesktopSettingsModalHost() {
  // 1. Hooks
  const navigate = useNavigate();
  const router = useRouter();
  const isDesktopLayout = useIsDesktopLayout();
  const search = useSearch({ strict: false }) as MapScreenSearchParams;
  const requestedSection = search.settings;
  const isOpen = isDesktopLayout && requestedSection !== undefined;
  // 로그인 모달이 같은 크기로 뜨는 동안에는 설정 모달을 내려 두 장이 겹쳐 보이지 않게 한다.
  // 주소는 그대로라 로그인을 닫거나 마치면 다시 나타난다.
  const isLoginModalOpen = useLoginModalStore((state) => state.isOpen);
  const account = useSettingsAccount({ isProfileEnabled: isOpen });
  const { preference: mapColorSchemePreference, setPreference } =
    useMapColorSchemePreference();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const noticeId = search.notice ?? null;
  const { doc: noticeDoc } = useNoticeById(
    isOpen && requestedSection === "notices" ? noticeId : null,
  );

  // 2. Derived values
  const currentLanguage = normalizeLanguage(languageTag()) ?? BASE_LOCALE;
  // 손님이 로그인 전용 하위 페이지 주소로 오면 내 정보를 보여 준다.
  const section: DesktopSettingsSection =
    requestedSection !== undefined &&
    !(account.isGuest && AUTH_REQUIRED_SECTIONS.has(requestedSection))
      ? requestedSection
      : DESKTOP_SETTINGS_SECTION.Profile;
  const isNoticeDetail = section === "notices" && noticeId !== null;
  const reportId = section === "reports" ? (search.report ?? null) : null;
  // 제보 상세의 보관함 이름은 본문 첫 줄에 상태와 함께 있다. 제목은 목록 이름을 그대로 둔다.
  const title = isNoticeDetail
    ? (noticeDoc?.title ?? m.settings_notice())
    : SECTION_TITLE[section]();

  const paneKey = isNoticeDetail
    ? `notice:${noticeId}`
    : reportId !== null
      ? `report:${reportId}`
      : section;

  // 3. Event handlers
  const replaceSettingsSearch = useCallback(
    (update: (search: SearchRecord) => SearchRecord) => {
      void navigate({
        to: ".",
        search: (previous: SearchRecord) => update(previous),
        state: (previous: object) => previous,
        replace: true,
      } as never);
    },
    [navigate],
  );

  const handleSelectSection = (next: DesktopSettingsSection) => {
    replaceSettingsSearch((previous) => ({
      ...withoutSettingsParams(previous),
      settings: next,
    }));
  };

  const handleSelectNotice = (id: number) => {
    replaceSettingsSearch((previous) => ({
      ...withoutSettingsParams(previous),
      settings: DESKTOP_SETTINGS_SECTION.Notices,
      notice: id,
    }));
  };

  const handleSelectReport = (id: number) => {
    replaceSettingsSearch((previous) => ({
      ...withoutSettingsParams(previous),
      settings: DESKTOP_SETTINGS_SECTION.Reports,
      report: id,
    }));
  };

  // 상세 번호만 걷어 내면 같은 하위 페이지의 목록이다.
  const handleBackToList = () => {
    handleSelectSection(section);
  };

  const handleClose = () => {
    const state = router.state.location.state as unknown as
      | SearchRecord
      | undefined;

    if (state?.[SETTINGS_ENTRY_STATE_KEY] === true) {
      router.history.back();
      return;
    }

    replaceSettingsSearch(withoutSettingsParams);
  };

  const handleSelectLanguage = (language: AppLanguage) => {
    switchAppLanguage(language);
  };

  // 4. Side effects
  // 설정을 닫으면(뒤로가기 포함) 열어 둔 확인 팝업을 함께 닫는다. 이 호스트는 지도에
  // 늘 붙어 있어 상태가 남고, 그대로 두면 설정을 다시 열 때 그 팝업이 함께 뜬다.
  // 로그인 모달 때문에 잠시 내린 동안은 isOpen 이 그대로라 닫지 않는다.
  const { resetPopups } = account;
  useEffect(() => {
    if (!isOpen) resetPopups();
  }, [isOpen, resetPopups]);

  useEffect(() => {
    // 첫 렌더의 isDesktopLayout 은 늘 false 다. 그 값만 믿고 옮기면 데스크톱에서도
    // 모달 대신 모바일 화면으로 간다. 지금 화면 폭을 직접 확인한다.
    // isDesktopLayout 은 창 폭이 바뀔 때 이 이펙트를 다시 돌리는 신호이기도 하다.
    if (
      requestedSection === undefined ||
      isDesktopLayout ||
      readIsDesktopLayout()
    ) {
      return;
    }

    void navigate({
      to: resolveMobileSettingsPath(requestedSection, search.notice),
      replace: true,
    } as never);
  }, [isDesktopLayout, requestedSection, search.notice, navigate]);

  // 5. Early returns
  if (!isOpen) {
    return null;
  }

  if (isLoginModalOpen) {
    return <SettingsAccountPopups account={account} />;
  }

  // 6. JSX return
  return (
    <>
      <DesktopSettingsModal
        section={section}
        title={title}
        paneKey={paneKey}
        onBack={paneKey !== section ? handleBackToList : undefined}
        onClose={handleClose}
        onSelectSection={handleSelectSection}
        profile={{
          isGuest: account.isGuest,
          email: account.email,
          profileImageUrl: account.profileImageUrl,
        }}
        languageValue={appLanguageLabelMap[currentLanguage]}
        themeValue={getMapColorSchemeLabel(mapColorSchemePreference)}
        appVersion={import.meta.env.VITE_APP_VERSION || "1.0.0"}
        modalRef={modalRef}
      >
        {section === "profile" ? (
          <DesktopSettingsProfilePane account={account} />
        ) : null}
        {section === "language" ? (
          <LanguageSettingList
            currentLanguage={currentLanguage}
            onSelectLanguage={handleSelectLanguage}
          />
        ) : null}
        {section === "theme" ? (
          <MapColorSchemeSettingList
            preference={mapColorSchemePreference}
            onSelectPreference={setPreference}
          />
        ) : null}
        {section === "favorites" ? <MyFavoritesList /> : null}
        {section === "reports" ? (
          reportId !== null ? (
            <DesktopSettingsReportDetailPane
              reportId={reportId}
              modalRef={modalRef}
            />
          ) : (
            <MyReportsList onSelectReport={handleSelectReport} />
          )
        ) : null}
        {section === "notices" ? (
          isNoticeDetail ? (
            <NoticeDetailByIdBody noticeId={noticeId} />
          ) : (
            <NoticeListBody onSelect={(doc) => handleSelectNotice(doc.id)} />
          )
        ) : null}
        {section === "service-guide" ? (
          <ServiceGuideContent
            {...getServiceGuideContentProps()}
            className={serviceGuideContent}
          />
        ) : null}
        {section === "terms" ? (
          <LegalDocumentBody documentType="TERMS" />
        ) : null}
        {section === "privacy" ? (
          <LegalDocumentBody documentType="PRIVACY" />
        ) : null}
      </DesktopSettingsModal>

      <SettingsAccountPopups
        account={account}
        previewPortalContainer={modalRef.current}
      />
    </>
  );
}

/**
 * 지도 화면에서 설정 모달을 여는 길. 새 칸을 하나 만들고 표시를 남겨, 닫기가 그
 * 칸을 되감게 한다. 지도 화면이 칸에 적어 둔 표시(깊이 등)는 그대로 옮겨 적는다.
 */
export const useOpenDesktopSettings = () => {
  const navigate = useNavigate();

  return useCallback(
    (section: DesktopSettingsSection = DESKTOP_SETTINGS_SECTION.Profile) => {
      void navigate({
        to: ".",
        search: (previous: SearchRecord) => ({
          ...withoutSettingsParams(previous),
          settings: section,
        }),
        state: (previous: object) => ({
          ...previous,
          [SETTINGS_ENTRY_STATE_KEY]: true,
        }),
      } as never);
    },
    [navigate],
  );
};

import { m } from "@repo/i18n";
import { IconNormalArrow24, IconX24 } from "@repo/ui/assets/icons";
import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import { Dialog, Modal, ModalOverlay } from "react-aria-components";
import { ProfileImage } from "#/entities/user/ui/profile-image/ProfileImage";
import {
  DESKTOP_SETTINGS_SECTION,
  type DesktopSettingsSection,
} from "../model/desktop-settings-section";
import {
  dialog,
  iconButton,
  nav,
  navGroupLabel,
  navItem,
  navItemValue,
  navList,
  navProfileEmail,
  navProfileItem,
  navProfileText,
  navTitle,
  navVersion,
  overlay,
  pane,
  paneBody,
  paneHeader,
  paneHeaderWithBack,
  paneTitle,
} from "./DesktopSettingsModal.css.ts";

interface NavItem {
  section: DesktopSettingsSection;
  label: string;
  value?: string;
}

export interface DesktopSettingsModalProps {
  section: DesktopSettingsSection;
  /** 오른쪽 칸 제목 */
  title: string;
  /** 오른쪽 칸 본문 */
  children: ReactNode;
  /** 오른쪽 칸이 다른 화면으로 바뀌었는지 가르는 값. 바뀌면 스크롤이 맨 위에서 시작한다. */
  paneKey: string;
  /** 있으면 제목 줄에 ← 를 둔다. 공지 상세처럼 한 단계 더 들어간 화면이다. */
  onBack?: () => void;
  onClose: () => void;
  onSelectSection: (section: DesktopSettingsSection) => void;
  profile: {
    isGuest: boolean;
    email: string;
    profileImageUrl?: string;
  };
  languageValue: string;
  themeValue: string;
  appVersion: string;
  /** 모달 DOM. 사진 원본 보기처럼 모달 위에 띄울 것을 이 안에 붙이는 데 쓴다. */
  modalRef?: Ref<HTMLDivElement>;
}

/**
 * 데스크톱 설정 모달의 틀. 왼쪽은 메뉴, 오른쪽은 고른 하위 페이지다.
 *
 * 무엇을 고를지·닫을지는 부르는 쪽(주소)이 정한다. 이 컴포넌트는 그리기만 한다.
 */
export function DesktopSettingsModal({
  section,
  title,
  children,
  paneKey,
  onBack,
  onClose,
  onSelectSection,
  profile,
  languageValue,
  themeValue,
  appVersion,
  modalRef,
}: DesktopSettingsModalProps) {
  // 1. Hooks
  const paneBodyRef = useRef<HTMLDivElement | null>(null);
  /** 상세로 들어가기 전 목록의 스크롤. ← 로 돌아오면 보던 줄에서 이어 본다. */
  const listScrollRef = useRef<{ paneKey: string; top: number } | null>(null);
  const isDetail = onBack !== undefined;

  // 2. Derived values
  const generalItems: NavItem[] = [
    {
      section: DESKTOP_SETTINGS_SECTION.Language,
      label: m.settings_language(),
      value: languageValue,
    },
    {
      section: DESKTOP_SETTINGS_SECTION.Theme,
      label: m.settings_dark_mode(),
      value: themeValue,
    },
  ];
  // 즐겨찾기·제보는 로그인해야 볼 수 있다. 모바일 설정과 같이 손님에게는 메뉴를 숨긴다.
  const activityItems: NavItem[] = profile.isGuest
    ? []
    : [
        {
          section: DESKTOP_SETTINGS_SECTION.Favorites,
          label: m.my_menu_favorite(),
        },
        {
          section: DESKTOP_SETTINGS_SECTION.Reports,
          label: m.my_menu_report_history(),
        },
      ];
  const infoItems: NavItem[] = [
    { section: DESKTOP_SETTINGS_SECTION.Notices, label: m.settings_notice() },
    {
      section: DESKTOP_SETTINGS_SECTION.ServiceGuide,
      label: m.settings_service_guide(),
    },
    { section: DESKTOP_SETTINGS_SECTION.Terms, label: m.settings_terms() },
    { section: DESKTOP_SETTINGS_SECTION.Privacy, label: m.settings_privacy() },
  ];

  // 3. Event handlers
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  const handlePaneScroll = () => {
    if (isDetail || !paneBodyRef.current) return;
    listScrollRef.current = { paneKey, top: paneBodyRef.current.scrollTop };
  };

  // 4. Side effects
  useLayoutEffect(() => {
    if (isDetail) return;

    const listScroll = listScrollRef.current;
    if (listScroll?.paneKey === paneKey && paneBodyRef.current) {
      paneBodyRef.current.scrollTop = listScroll.top;
      return;
    }

    // 다른 하위 페이지로 옮겼으면 앞 목록의 자리는 버린다.
    listScrollRef.current = null;
  }, [isDetail, paneKey]);

  // 6. JSX return
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={handleOpenChange}
      className={overlay}
    >
      <Modal ref={modalRef}>
        <Dialog className={dialog} aria-label={m.settings_title()}>
          <nav className={nav} aria-label={m.settings_title()}>
            <h2 className={navTitle}>{m.settings_title()}</h2>

            <button
              type="button"
              className={[navItem, navProfileItem].join(" ")}
              aria-current={
                section === DESKTOP_SETTINGS_SECTION.Profile
                  ? "page"
                  : undefined
              }
              onClick={() => onSelectSection(DESKTOP_SETTINGS_SECTION.Profile)}
            >
              <ProfileImage
                src={profile.profileImageUrl ?? ""}
                size={36}
                placeholderTone={profile.isGuest ? "guest" : "default"}
                alt=""
              />
              <span className={navProfileText}>
                <span>{m.settings_my_info()}</span>
                <span className={navProfileEmail}>{profile.email}</span>
              </span>
            </button>

            <NavGroup
              label={m.settings_group_general()}
              items={generalItems}
              section={section}
              onSelectSection={onSelectSection}
            />
            <NavGroup
              label={m.my_activity_aria()}
              items={activityItems}
              section={section}
              onSelectSection={onSelectSection}
            />
            <NavGroup
              label={m.settings_group_info()}
              items={infoItems}
              section={section}
              onSelectSection={onSelectSection}
            />

            <p className={navVersion}>
              {m.settings_version_prefix()} {appVersion}
            </p>
          </nav>

          <section className={pane} aria-label={title}>
            <header
              className={
                onBack ? [paneHeader, paneHeaderWithBack].join(" ") : paneHeader
              }
            >
              {onBack ? (
                <button
                  type="button"
                  className={iconButton}
                  aria-label={m.settings_back_aria()}
                  onClick={onBack}
                >
                  <IconNormalArrow24 direction="left" />
                </button>
              ) : null}
              <h3 className={paneTitle}>{title}</h3>
              <button
                type="button"
                className={iconButton}
                aria-label={m.settings_close_aria()}
                onClick={onClose}
              >
                <IconX24 />
              </button>
            </header>

            <div
              key={paneKey}
              ref={paneBodyRef}
              // 라우터의 스크롤 복원은 요소의 자리로 칸을 가려, 이름이 없으면 목록의 스크롤을
              // 상세에 덮어쓴다. 화면마다 이름을 달리해 서로 다른 칸으로 보게 한다.
              data-scroll-restoration-id={`desktop-settings:${paneKey}`}
              className={paneBody}
              onScroll={handlePaneScroll}
            >
              {children}
            </div>
          </section>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

interface NavGroupProps {
  label: string;
  items: NavItem[];
  section: DesktopSettingsSection;
  onSelectSection: (section: DesktopSettingsSection) => void;
}

function NavGroup({ label, items, section, onSelectSection }: NavGroupProps) {
  if (items.length === 0) return null;

  return (
    <>
      <p className={navGroupLabel}>{label}</p>
      <ul className={navList}>
        {items.map((item) => (
          <li key={item.section}>
            <button
              type="button"
              className={navItem}
              aria-current={item.section === section ? "page" : undefined}
              onClick={() => onSelectSection(item.section)}
            >
              <span>{item.label}</span>
              {item.value ? (
                <span className={navItemValue}>{item.value}</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

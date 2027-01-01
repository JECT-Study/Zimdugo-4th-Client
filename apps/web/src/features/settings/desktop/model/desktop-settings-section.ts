/**
 * 데스크톱 설정 모달의 하위 페이지.
 *
 * 데스크톱은 설정을 지도 위 모달로 연다. 무엇을 보고 있는지는 지도 주소의
 * `?settings=<키>` 가 정하고, 공지 상세는 `&notice=<번호>`,
 * 제보 상세는 `&report=<번호>` 를 더한다.
 * 뒤로가기·새로고침이 모달을 그대로 되살린다.
 */
export const DESKTOP_SETTINGS_SECTION = {
  Profile: "profile",
  Language: "language",
  Theme: "theme",
  Favorites: "favorites",
  Reports: "reports",
  Notices: "notices",
  ServiceGuide: "service-guide",
  Terms: "terms",
  Privacy: "privacy",
} as const;

export type DesktopSettingsSection =
  (typeof DESKTOP_SETTINGS_SECTION)[keyof typeof DESKTOP_SETTINGS_SECTION];

const SECTION_VALUES = new Set<string>(Object.values(DESKTOP_SETTINGS_SECTION));

/** 로그인해야 볼 수 있는 하위 페이지. 손님이면 메뉴에 없고, 주소로 와도 내 정보로 돌린다. */
export const AUTH_REQUIRED_SECTIONS: ReadonlySet<DesktopSettingsSection> =
  new Set([
    DESKTOP_SETTINGS_SECTION.Favorites,
    DESKTOP_SETTINGS_SECTION.Reports,
  ]);

export const readDesktopSettingsSectionParam = (
  value: unknown,
): DesktopSettingsSection | undefined =>
  typeof value === "string" && SECTION_VALUES.has(value)
    ? (value as DesktopSettingsSection)
    : undefined;

/** 주소에 적힌 상세 번호(공지·제보)를 읽는다. 양의 정수가 아니면 버린다. */
export const parseDetailId = (value: unknown): number | null => {
  const raw = typeof value === "number" ? String(value) : value;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

/** 모바일 설정 화면 경로 → 데스크톱 모달 하위 페이지. 경로는 로케일 접두사를 뗀 값이다. */
export const resolveDesktopSettingsTarget = (
  pathname: string,
): { section: DesktopSettingsSection; notice?: number } | null => {
  const path = pathname.replace(/\/+$/, "") || "/";

  const noticeMatch = /^\/notices\/([^/]+)$/.exec(path);
  if (noticeMatch) {
    const notice = parseDetailId(noticeMatch[1]);
    return notice != null
      ? { section: DESKTOP_SETTINGS_SECTION.Notices, notice }
      : { section: DESKTOP_SETTINGS_SECTION.Notices };
  }

  switch (path) {
    case "/settings":
      return { section: DESKTOP_SETTINGS_SECTION.Profile };
    case "/settings/language":
      return { section: DESKTOP_SETTINGS_SECTION.Language };
    case "/settings/theme":
      return { section: DESKTOP_SETTINGS_SECTION.Theme };
    case "/settings/service-guide":
      return { section: DESKTOP_SETTINGS_SECTION.ServiceGuide };
    case "/settings/terms":
      return { section: DESKTOP_SETTINGS_SECTION.Terms };
    case "/settings/privacy":
      return { section: DESKTOP_SETTINGS_SECTION.Privacy };
    case "/notices":
      return { section: DESKTOP_SETTINGS_SECTION.Notices };
    case "/my/favorites":
      return { section: DESKTOP_SETTINGS_SECTION.Favorites };
    case "/my/reports":
      return { section: DESKTOP_SETTINGS_SECTION.Reports };
    default:
      return null;
  }
};

/** 데스크톱 모달 하위 페이지 → 모바일 설정 화면 경로. 창을 좁혀 모바일이 되면 이리로 옮긴다. */
export const resolveMobileSettingsPath = (
  section: DesktopSettingsSection,
  notice?: number,
): string => {
  switch (section) {
    case DESKTOP_SETTINGS_SECTION.Profile:
      return "/settings";
    case DESKTOP_SETTINGS_SECTION.Notices:
      return notice != null ? `/notices/${notice}` : "/notices";
    case DESKTOP_SETTINGS_SECTION.Favorites:
      return "/my/favorites";
    case DESKTOP_SETTINGS_SECTION.Reports:
      return "/my/reports";
    default:
      return `/settings/${section}`;
  }
};

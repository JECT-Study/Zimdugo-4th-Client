import {
  compactDeviceSelector,
  desktopLayoutFlagSelector,
  desktopLayoutSelector,
  desktopMediaQuery,
  layoutScale,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";

/** 헤더 높이. 로고 버튼이 세로로 이만큼 눌리도록 같은 값을 쓴다. */
const HEADER_HEIGHT = "48px";

export const header = style({
  position: "absolute",
  top: "env(safe-area-inset-top, 0px)",
  left: 0,
  right: 0,
  // 검색 바와 같은 ui 레이어에 두면 나중에 그려지는 검색 바가 위로 올라와
  // 펼친 언어 목록(52px~)이 검색 바(60px~)에 가린다. 한 단계 위로 올린다.
  zIndex: `calc(${vars.zIndex.ui} + 1)`,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",
  maxWidth: vars.layout.appMaxWidth,
  height: HEADER_HEIGHT,
  margin: "0 auto",
  // 가로모드에서는 노치(다이내믹 아일랜드)가 좌우로 온다. 세로에서는 inset 이
  // 0 이라 지금 여백 그대로고, 가로에서만 노치만큼 안으로 들어온다.
  padding: `0 ${vars.layout.safeAreaInlineEnd} 0 max(30px, env(safe-area-inset-left, 0px))`,
  boxSizing: "border-box",
  backgroundColor: vars.color.bg.default,
  selectors: {
    [compactDeviceSelector]: {
      maxWidth: "none",
    },
  },
  "@media": {
    [`screen and (min-width: ${layoutScale.tabletBreakpoint})`]: {
      maxWidth: vars.layout.tabletAppMaxWidth,
    },
    /*
     * 데스크톱: 헤더는 왼쪽 위 카드의 로고 줄이 된다. 카드의 흰 바탕과 그림자는
     * 검색 바 레이어가 로고 줄까지 덮어 그리므로, 여기서는 투명하게 두어 이음매가
     * 생기지 않게 한다. 유틸 버튼은 actions 가 화면 오른쪽 위로 따로 띄운다.
     */
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          top: vars.layout.desktopInset,
          left: vars.layout.desktopInset,
          right: "auto",
          width: vars.layout.desktopPanelWidth,
          maxWidth: "none",
          height: vars.layout.desktopHeader,
          margin: 0,
          padding: `0 ${vars.spacing[20]}`,
          backgroundColor: "transparent",
        },
      },
    },
  },
});

export const logoButton = style({
  display: "inline-flex",
  alignItems: "center",
  flexShrink: 0,
  // 로고 svg 는 16px 라, 높이를 안 주면 누를 수 있는 곳도 16px 로 좁아진다.
  height: HEADER_HEIGHT,
  padding: 0,
  border: "none",
  background: "none",
  cursor: "pointer",
  "@media": {
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          height: vars.layout.desktopHeader,
        },
      },
    },
  },
});

export const logo = style({
  width: "78px",
  height: "16px",
  flexShrink: 0,
  "@media": {
    // 원본 비율(78:16) 그대로 24px 높이로 키운다.
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          width: "117px",
          height: "24px",
        },
      },
    },
  },
});

export const actions = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: vars.spacing[12],
  minWidth: 0,
  "@media": {
    /*
     * 데스크톱: 언어·테마·내 정보를 화면 오른쪽 위의 흰 알약 하나로 묶는다.
     * 헤더는 transform 이 없어 fixed 가 뷰포트를 기준으로 잡힌다.
     */
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          position: "fixed",
          top: vars.layout.desktopInset,
          right: vars.layout.desktopInset,
          gap: vars.spacing[8],
          padding: "6px",
          borderRadius: vars.radius.max,
          backgroundColor: vars.color.bg.default,
          boxShadow: vars.shadow[2],
        },
      },
    },
  },
});

/**
 * 알약 안에서는 버튼마다 그림자를 빼고, 마우스를 올리면 바탕만 바꾼다.
 *
 * 플래그 셀렉터가 `&:focus-visible` 보다 구체적이라, 그림자를 빼는 규칙이 포커스 링까지
 * 지운다. 포커스 링은 같은 명시도로 다시 건다.
 */
const desktopPillButton = {
  selectors: {
    [desktopLayoutSelector]: {
      boxShadow: "none",
    },
    [`${desktopLayoutFlagSelector} &:hover`]: {
      backgroundColor: vars.color.bg.surface,
    },
    [`${desktopLayoutFlagSelector} &:focus-visible`]: {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
} as const;

/**
 * 언어 목록이 열린 동안만 헤더를 바텀시트 위로 올린다.
 *
 * 헤더가 z-index 로 쌓임 맥락을 만들어 목록이 헤더 밖으로 못 올라간다. 상세 시트를
 * full 로 열면 시트 상단이 112px 까지 올라오는데 목록은 46px 부터 아래로 펼쳐지므로,
 * 그대로 두면 두 번째 항목부터 시트(z-index 1000) 뒤에 가려 고를 수 없다.
 * 헤더 자체는 48px 높이라 full 시트와 겹치지 않아 올려도 시트를 가리지 않는다.
 */
export const headerAboveBottomSheet = style({
  zIndex: `calc(${vars.zIndex.bottomSheet} + 1)`,
});

/** 펼친 트리거와 선택지 목록이 같은 너비를 쓴다. */
const languageMenuWidth = "164px";

/**
 * 좁은 화면에서 쓰는 폭.
 *
 * 헤더는 로고와 액션을 양 끝으로 미는데 로고도 액션도 줄지 않는다. 360px 에서
 * 언어 메뉴를 펼치면 로고 78 + 액션 252 = 330 이 되어 가용 폭(314)을 넘고,
 * 액션이 로고 위로 18px 겹친다. 겹치지 않는 최대치는 148 이라 여유를 두고
 * 140 을 쓴다. 390px 부터는 원래 폭으로 충분하다.
 */
const narrowLanguageMenuWidth = "140px";
const narrowHeaderQuery = "screen and (max-width: 389px)";

export const languageDropdown = style({
  position: "relative",
  display: "inline-flex",
  flexDirection: "column",
  alignItems: "flex-end",
  width: "32px",
  zIndex: 2,
});

export const languageDropdownExpanded = style({
  width: "max-content",
});

export const languageTrigger = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "flex-start",
  width: "32px",
  height: "32px",
  minHeight: "32px",
  padding: "4px",
  border: 0,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  color: vars.color.text.title,
  boxShadow: vars.shadow[1],
  cursor: "pointer",
  outline: "none",
  overflow: "hidden",
  selectors: {
    [`${languageDropdownExpanded} &`]: {
      width: languageMenuWidth,
      height: "36px",
      // 넓어진 폭 안에서 국기와 라벨만 가운데로 모은다. 화살표는 오른쪽 끝 고정.
      justifyContent: "center",
      gap: "4px",
      padding: "2px 6px",
      border: `1px solid ${vars.color.brand.primary}`,
    },
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
  "@media": {
    [narrowHeaderQuery]: {
      selectors: {
        [`${languageDropdownExpanded} &`]: {
          width: narrowLanguageMenuWidth,
        },
      },
    },
    [desktopMediaQuery]: desktopPillButton,
  },
});

export const languageTriggerLabel = style({
  flexShrink: 0,
  color: vars.color.text.content,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: "17px",
  opacity: 0,
  whiteSpace: "nowrap",
  transform: "translateX(-4px)",
});

export const languageChevron = style({
  // 국기·라벨의 가운데 정렬에 끼어들지 않도록 흐름에서 빼 오른쪽 끝에 둔다.
  position: "absolute",
  right: "6px",
  top: "50%",
  width: 0,
  height: 0,
  marginTop: "-3px",
  flexShrink: 0,
  opacity: 0,
  borderLeft: "5px solid transparent",
  borderRight: "5px solid transparent",
  borderTop: `6px solid ${vars.color.text.title}`,
  transform: "translateX(-4px)",
});

export const languageOptions = style({
  position: "absolute",
  top: "46px",
  right: 0,
  display: "flex",
  flexDirection: "column",
  width: languageMenuWidth,
  paddingTop: "6px",
  paddingBottom: "5px",
  borderRadius: vars.radius[6],
  backgroundColor: vars.color.bg.default,
  boxShadow: vars.shadow[2],
  overflow: "hidden",
  transformOrigin: "top right",
  "@media": {
    [narrowHeaderQuery]: {
      width: narrowLanguageMenuWidth,
    },
  },
});

export const languageOption = style({
  display: "grid",
  gridTemplateColumns: "24px 1fr 16px",
  alignItems: "center",
  gap: vars.spacing[8],
  width: "100%",
  minHeight: "41px",
  padding: `8px ${vars.spacing[8]}`,
  border: 0,
  borderBottom: `1px solid ${vars.color.border.default}`,
  backgroundColor: vars.color.bg.default,
  // text.disable(#CACACA)은 흰 배경 대비 1.6:1 로 12px 본문 기준 WCAG 를 통과하지
  // 못한다. 선택 여부는 배경 톤과 체크 아이콘이 이미 구분해 준다.
  color: vars.color.text.content,
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&:last-child": {
      borderBottom: 0,
    },
    "&:hover": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:focus-visible": {
      boxShadow: `inset 0 0 0 2px ${vars.color.focus}`,
    },
  },
});

export const languageOptionSelected = style({
  backgroundColor: vars.color.bg.surface,
  color: vars.color.text.title,
});

export const languageOptionText = style({
  minWidth: 0,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "17px",
  textAlign: "left",
  whiteSpace: "nowrap",
});

export const languageCheckIcon = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "16px",
  height: "16px",
  color: vars.color.brand.primary,
});

globalStyle(`${languageCheckIcon} svg`, {
  width: "16px",
  height: "16px",
});

/**
 * 지도 색 테마 버튼.
 *
 * 접힌 언어 트리거와 같은 형태(32px 원형, 그림자 1)를 쓴다. 헤더 우측 액션은
 * 모두 같은 크기로 서야 간격이 고르다.
 */
export const colorSchemeButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "32px",
  height: "32px",
  padding: "4px",
  border: 0,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  color: vars.color.text.title,
  boxShadow: vars.shadow[1],
  cursor: "pointer",
  outline: "none",
  flexShrink: 0,
  selectors: {
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
  "@media": {
    [desktopMediaQuery]: desktopPillButton,
  },
});

export const profileButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "32px",
  height: "32px",
  padding: 0,
  border: 0,
  borderRadius: vars.radius.max,
  backgroundColor: "transparent",
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
  "@media": {
    [desktopMediaQuery]: desktopPillButton,
  },
});

/*
 * 프로필은 그림자와 바탕을 버튼이 아니라 안의 아이콘·사진이 그린다. 알약 안에서는 옆
 * 버튼들처럼 평평하게 두고, 마우스를 올리면 버튼 바탕이 비치게 한다.
 */
globalStyle(
  `${desktopLayoutFlagSelector} ${profileButton}:not([aria-busy="true"]) > *`,
  {
    "@media": {
      [desktopMediaQuery]: {
        backgroundColor: "transparent",
        boxShadow: "none",
      },
    },
  },
);

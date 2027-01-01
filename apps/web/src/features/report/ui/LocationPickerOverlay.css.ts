import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import {
  compactDeviceSelector,
  desktopLayoutSelector,
  desktopMediaQuery,
  layoutScale,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { keyframes, style } from "@vanilla-extract/css";

/** 왼쪽 패널을 뺀 지도의 가운데. 컴포넌트의 DESKTOP_LEFT_INSET_PX 와 같은 폭을 쓴다. */
const DESKTOP_PIN_LEFT = `calc(50% + (${vars.layout.desktopInset} + ${vars.layout.desktopPanelWidth}) / 2)`;

const bounceAnimation = keyframes({
  "0%": { transform: "translateY(0)" },
  "50%": { transform: "translateY(-15px)" },
  "100%": { transform: "translateY(0)" },
});

export const overlayContainer = style({
  position: "fixed",
  top: 0,
  left: "50%",
  transform: "translateX(-50%)",
  width: "100%",
  maxWidth: vars.layout.appMaxWidth,
  height: "100dvh",
  backgroundColor: vars.color.bg.default,
  zIndex: 200,
  overflow: "hidden",
  // 스크립트로만 받는 포커스다. 화면 전체에 테두리를 두르지 않는다.
  outline: "none",
  selectors: {
    [compactDeviceSelector]: {
      maxWidth: "100%",
    },
  },
  "@media": {
    [`screen and (min-width: ${layoutScale.tabletBreakpoint})`]: {
      maxWidth: vars.layout.tabletAppMaxWidth,
      selectors: {
        [compactDeviceSelector]: {
          maxWidth: "100%",
        },
      },
    },
    // 데스크톱: 덮어 뜨는 창이 아니라 작성 패널 뒤에 늘 깔린 지도다.
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          position: "absolute",
          left: 0,
          transform: "none",
          maxWidth: "none",
          height: "100%",
          zIndex: 0,
        },
      },
    },
  },
});

export const backButton = style({
  position: "absolute",
  top: "calc(env(safe-area-inset-top, 0px) + 16px)",
  left: vars.spacing[16],
  width: "48px",
  height: "48px",
  padding: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: vars.color.bg.default,
  border: "none",
  borderRadius: vars.radius.max,
  boxShadow: "0 4px 16px rgba(22, 24, 28, 0.16)",
  cursor: "pointer",
  color: vars.color.icon.default,
  flexShrink: 0,
  zIndex: 210,
  selectors: {
    [`${darkColorSchemeSelector} &`]: {
      boxShadow: vars.shadow[2],
    },
  },
});

export const backIcon = style({
  flexShrink: 0,
});

export const mapWrapper = style({
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "var(--first-paint-map, #FFFFFF)",
  selectors: {
    '&[data-locked="true"]': {
      cursor: "not-allowed",
    },
  },
});

export const map = style({
  width: "100%",
  height: "100%",
  selectors: {
    // 끌기·휠·더블클릭·터치를 한꺼번에 막고, 색을 빼 핀만 도드라지게 한다.
    [`${mapWrapper}[data-locked="true"] &`]: {
      pointerEvents: "none",
      filter: "grayscale(0.85) opacity(0.7)",
    },
  },
});

export const centerPinContainer = style({
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -100%)", // 핀의 끝이 중앙에 오도록
  zIndex: 5,
  pointerEvents: "none", // 지도 조작 방해 금지
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  "@media": {
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          left: DESKTOP_PIN_LEFT,
        },
      },
    },
  },
});

/** 데스크톱에서 핀 위에 뜨는 안내. 핀 위치에 영향을 주지 않도록 띄운다. */
export const pinGuide = style({
  position: "absolute",
  bottom: "calc(100% + 8px)",
  padding: `${vars.spacing[8]} ${vars.spacing[12]}`,
  borderRadius: vars.radius[8],
  backgroundColor: vars.color.palette.gray[800],
  selectors: {
    [`${darkColorSchemeSelector} &`]: {
      backgroundColor: vars.color.bg.control,
    },
  },
  color: vars.color.text.white,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "1.4",
  whiteSpace: "nowrap",
});

/** 위치가 고정된 동안 핀 위에 남아 있는 표시. 잠깐 뜨는 안내와 색을 달리한다. */
export const lockedBadge = style({
  position: "absolute",
  bottom: "calc(100% + 8px)",
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[4],
  padding: `${vars.spacing[8]} ${vars.spacing[12]}`,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  boxShadow: vars.shadow[2],
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.Bold,
  lineHeight: "1.4",
  whiteSpace: "nowrap",
});

export const centerPin = style({
  width: "40px",
  height: "48px",
  filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.2))",
  transition: "transform 0.2s ease-out",
  selectors: {
    "&.bounce": {
      animation: `${bounceAnimation} 0.4s ease-out`,
    },
  },
});

export const myLocationButton = style({
  position: "absolute",
  right: vars.spacing[16],
  bottom: "calc(env(safe-area-inset-bottom, 0px) + 200px)", // 하단 플로팅 패널 위로 조정
  width: "48px",
  height: "48px",
  borderRadius: "24px",
  backgroundColor: vars.color.bg.default,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: vars.shadow[2],
  zIndex: 5,
  cursor: "pointer",
  transition: "bottom 0.3s ease",
  "@media": {
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          // 확인 패널은 피할 필요가 없고, 오른쪽 아래 네이버 로고만 가리지 않게 한다.
          bottom: "36px",
        },
      },
    },
  },
  selectors: {
    "&:disabled": {
      opacity: 0.45,
      cursor: "not-allowed",
    },
  },
});

export const bottomPanel = style({
  position: "absolute",
  bottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
  left: vars.layout.sidePadding,
  right: vars.layout.sidePadding,
  padding: vars.spacing[20],
  backgroundColor: vars.color.bg.default,
  borderRadius: vars.radius[16],
  boxShadow: vars.shadow[3], // 하단 패널은 조금 더 강조된 그림자
  zIndex: 10,
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[16],
  "@media": {
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          left: DESKTOP_PIN_LEFT,
          right: "auto",
          width: "400px",
          transform: "translateX(-50%)",
        },
      },
    },
  },
  selectors: {
    // 작성 패널에서 위치 칸을 누르면 이 패널로 포커스를 옮겨 어디서 정하는지 보인다.
    "&:focus": {
      outline: `2px solid ${vars.color.focus}`,
      outlineOffset: "2px",
    },
  },
});

/** 로딩 동안 지도와 그 위의 핀·버튼·카드를 모두 덮는다. 뒤로 가기만 위에 남는다. */
export const loadingCover = style({
  position: "absolute",
  inset: 0,
  zIndex: 20,
});

/** 데스크톱에서 안내가 왼쪽 패널을 뺀 지도의 가운데에 오게 한다. */
export const loadingArea = style({
  boxSizing: "border-box",
  "@media": {
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          paddingLeft: `calc(${vars.layout.desktopInset} + ${vars.layout.desktopPanelWidth})`,
        },
      },
    },
  },
});

export const addressInfo = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[4],
});

export const addressLabel = style({
  fontSize: vars.typography.fontSize[12],
  color: vars.color.text.disable,
  fontWeight: vars.typography.fontWeight.Medium,
});

export const addressText = style({
  fontSize: vars.typography.fontSize[18],
  color: vars.color.text.title,
  fontWeight: vars.typography.fontWeight.Bold,
  lineHeight: vars.typography.lineHeight.normal,
  minHeight: "27px",
});

export const panelActions = style({
  display: "flex",
  gap: vars.spacing[8],
});

export const resetButton = style({
  flexShrink: 0,
});

export const confirmButton = style({
  flex: 1,
  minWidth: 0,
});

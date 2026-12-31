import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import {
  compactDeviceSelector,
  desktopLayoutSelector,
  desktopMediaQuery,
  layoutScale,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { globalStyle, keyframes, style } from "@vanilla-extract/css";
import { MAP_CONTROL_BOTTOM } from "#/entities/map/ui/map-control-stack-fallback";

export const mapContainer = style({
  width: "100%",
  height: "100%",
  backgroundColor: "var(--first-paint-map, #f0f0f0)",
  flex: 1,
  touchAction: "none",
  WebkitUserSelect: "none",
  WebkitTapHighlightColor: "rgba(0,0,0,0)",
});

/**
 * 지도 위에 얹히는 화면.
 *
 * 지도가 레이아웃 라우트로 올라가면서(#215 의 1-3) 이 상자 바깥에 놓였다. 흐름을
 * 차지하면 지도와 높이를 나눠 가지므로, 지도를 덮는 층으로 띄운다.
 *
 * 직계 자식은 전부 스스로 자리를 잡는 오버레이(헤더·검색바·시트 셋·컨트롤·팝업·
 * 안내)라, 이 상자 자체는 아무 데도 닿지 않아야 한다. 닿으면 지도를 끌 수 없다.
 * 그래서 상자는 포인터를 흘려보내고 자식만 되살린다.
 */
export const pageWrapper = style({
  display: "flex",
  flexDirection: "column",
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
});

globalStyle(`${pageWrapper} > *`, {
  pointerEvents: "auto",
});

// 우측 상단 컨트롤 스택 (검색창 아래)
export const topControlStack = style({
  position: "absolute",
  top: "112px", // 검색창(52px) + 검색창 높이(48px) + 간격(12px)
  right: vars.spacing[16],
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[8],
  zIndex: vars.zIndex.ui,
});

// 우측 하단 컨트롤 스택 (새로고침 + 현재 위치)
export const locationControlStack = style({
  position: "fixed",
  left: "50%",
  bottom: MAP_CONTROL_BOTTOM,
  transform: "translateX(-50%)",
  width: "100%",
  maxWidth: vars.layout.appMaxWidth,
  paddingRight: vars.layout.safeAreaInlineEnd,
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  gap: vars.spacing[12],
  zIndex: 350,
  pointerEvents: "none",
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
    /*
     * 데스크톱: 가운데 열이 아니라 화면 오른쪽 아래에 둔다. 왼쪽 카드·가운데 시트와
     * 겹치지 않아 시트를 따라 오르지도 않는다(_map._screen 의 mapControlBaseBottom).
     */
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          maxWidth: "none",
          paddingRight: vars.layout.desktopInset,
        },
      },
    },
  },
});

export const locationButton = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "42px",
  height: "42px",
  borderRadius: vars.radius.max,
  cursor: "pointer",
  backgroundColor: vars.color.bg.default,
  border: `1px solid ${vars.color.border.subtle}`,
  boxShadow: vars.shadow[1],
  outline: "2px solid transparent",
  outlineOffset: "2px",
  padding: 0,
  pointerEvents: "auto",
  ":focus-visible": {
    boxShadow: `0 0 0 3px ${vars.color.bg.default}, 0 0 0 5px ${vars.color.brand.primary}`,
    outlineColor: vars.color.brand.primary,
  },
  "@media": {
    "(forced-colors: active)": {
      ":focus-visible": {
        boxShadow: "none",
        outline: "2px solid Highlight",
      },
    },
  },
});

export const myLocationIcon = style({
  width: "30px",
  height: "30px",
  transform: "translate(1.25px, 1.25px)",
});

const spin = keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});

/**
 * 지도 위 스낵바(위치 복구 안내·첫 방문 안내)의 자리.
 *
 * 왼쪽은 상단 검색바와 같은 선에, 아랫변은 내 위치 버튼의 아랫변에 맞춘다.
 * 오른쪽은 컨트롤 스택(버튼 42px + 간격 22px) 자리를 비워 둔다. 스낵바는 너비가
 * 100% 라 자기 margin 으로는 줄어들지 않으므로 이 상자의 패딩으로 잡는다.
 */
export const mapSnackbarPositioner = style({
  position: "fixed",
  left: "50%",
  bottom: MAP_CONTROL_BOTTOM,
  transform: "translateX(-50%)",
  width: "100%",
  maxWidth: vars.layout.appMaxWidth,
  paddingLeft: vars.layout.safeAreaInlineStart,
  paddingRight: `calc(${vars.layout.safeAreaInlineEnd} + 64px)`,
  boxSizing: "border-box",
  zIndex: vars.zIndex.toast,
  pointerEvents: "none",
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
  },
});

export const refreshButtonDisabled = style({
  cursor: "not-allowed",
});

export const refreshIconSpinning = style({
  animation: `${spin} 0.45s ease-out 1`,
});

const controlStatusBadge = style({
  position: "absolute",
  inset: 0,
  margin: "auto",
  width: "24px",
  height: "24px",
  borderRadius: vars.radius.max,
  backgroundColor: "rgba(255, 255, 255, 0.92)",
  color: vars.color.text.title,
  border: `1px solid ${vars.color.border.strong}`,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1,
  pointerEvents: "none",
  boxShadow: vars.shadow[1],
  selectors: {
    [`${darkColorSchemeSelector} &`]: {
      backgroundColor: "rgba(28, 29, 33, 0.92)",
    },
  },
});

export const refreshCooldownBadge = style([
  controlStatusBadge,
  {
    fontSize: "13px",
    fontWeight: vars.typography.fontWeight.SemiBold,
    lineHeight: 1,
  },
]);

export const locationLoadingBadge = style([
  controlStatusBadge,
  {
    selectors: {
      "&::after": {
        content: '""',
        display: "inline-block",
        width: "12px",
        height: "12px",
        borderRadius: vars.radius.max,
        border: `2px solid ${vars.color.border.default}`,
        borderTopColor: vars.color.brand.primary,
        animation: `${spin} 0.8s linear infinite`,
      },
    },
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        selectors: {
          "&::after": {
            animation: "none",
          },
        },
      },
    },
  },
]);

export const controlButton = style({
  width: "48px",
  height: "48px",
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  border: `1px solid ${vars.color.border.subtle}`,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: vars.shadow[1],
  cursor: "pointer",
  outline: "none",
  pointerEvents: "auto",
  ":active": {
    backgroundColor: vars.color.bg.surface,
  },
  ":focus-visible": {
    outline: `2px solid ${vars.color.brand.primary}`,
    outlineOffset: "2px",
  },
});

const markerScaleUp = keyframes({
  "0%": { transform: "scale(0.9)", opacity: 0.8 },
  "100%": { transform: "scale(1.5)", opacity: 1 },
});

const markerScaleDown = keyframes({
  "0%": { transform: "scale(1.5)" },
  "100%": { transform: "scale(1)" },
});

const markerSpreadOut = keyframes({
  "0%": {
    transform: "translate(var(--spread-x, 0px), var(--spread-y, 0px)) scale(0)",
    opacity: 0,
  },
  "100%": {
    transform: "translate(0px, 0px) scale(1)",
    opacity: 1,
  },
});

const FAVORITE_MARKER_POP = keyframes({
  "0%": { transform: "scale(0.72) rotate(-6deg)", opacity: 0.65 },
  "55%": { transform: "scale(1.18) rotate(3deg)", opacity: 1 },
  "75%": { transform: "scale(0.96) rotate(-1deg)" },
  "100%": { transform: "scale(1) rotate(0deg)", opacity: 1 },
});

globalStyle(".map-marker-item", {
  transformOrigin: "center center",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

globalStyle(".map-marker-item.selected-active", {
  animation: `${markerScaleUp} 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`,
});

globalStyle(".map-marker-item.selected-static", {
  transform: "scale(1.5)",
  animation: "none",
});

globalStyle(".map-marker-item.unselected-active", {
  animation: `${markerScaleDown} 0.2s ease-out forwards`,
});

globalStyle(".map-marker-item.normal", {
  transform: "scale(1)",
  animation: "none",
});

globalStyle(".map-marker-item.spread", {
  animation: `${markerSpreadOut} 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards`,
});

globalStyle(".map-marker-visual", {
  width: "100%",
  height: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transformOrigin: "center center",
});

globalStyle(".map-marker-visual.favorite-added", {
  animation: `${FAVORITE_MARKER_POP} 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`,
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },
});

globalStyle(".map-marker-offset-wrapper", {
  position: "relative",
  transformOrigin: "center center",
});

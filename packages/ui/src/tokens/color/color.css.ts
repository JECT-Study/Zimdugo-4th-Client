import { createGlobalTheme, globalStyle } from "@vanilla-extract/css";
import { darkColorSchemeSelector } from "./color-scheme.ts";

const palette = {
  gray: {
    100: "#FFFFFF",
    200: "#F5F5F5",
    300: "#EEEEEE",
    400: "#E1E1E1",
    500: "#CACACA",
    600: "#8E8E8E",
    700: "#4B4B4B",
    800: "#16181C",
  },
  blue: {
    100: "#EAEEFD",
    200: "#D3DBFA",
    300: "#718CEF",
    400: "#667ED7",
    500: "#5A70BF",
  },
  red: {
    100: "#FFD3D3",
    200: "#FF9C9C",
    300: "#FF6565",
    400: "#D34141",
  },
  green: {
    100: "#E2F3E7",
    200: "#C7EFC5",
    300: "#97F69C",
    400: "#6AEB70",
    500: "#3BD569",
    600: "#15B344",
    700: "#1D7C3A",
  },
  opacity: {
    200: "rgba(75, 75, 75, 0.20)",
    400: "rgba(75, 75, 75, 0.40)",
    600: "rgba(75, 75, 75, 0.60)",
    800: "rgba(75, 75, 75, 0.80)",
  },
} as const;

/** 다크 테마에서만 쓰는 회색 단계. 숫자가 클수록 밝다. */
const darkGray = {
  100: "#121316",
  200: "#1C1D21",
  300: "#2C2E34",
  400: "#3A3D44",
  500: "#5E626A",
  /** 화면 표면(200) 위에서 3:1 을 넘는 가장 어두운 단계. 옅은 아이콘용 */
  530: "#74787F",
  /** 화면 표면(200) 위에서 4.5:1 을 넘는 단계. 옅은 글자용 */
  550: "#858991",
  600: "#9A9EA6",
  700: "#C9CCD1",
  800: "#F2F3F5",
} as const;

/**
 * CSS 가 붙기 전 첫 페인트에 쓰는 다크 배경. 인라인 스타일은 토큰을 읽지 못한다.
 * 토큰의 bg.surface·bg.default·border.default 와 같은 값이다.
 */
export const DARK_FIRST_PAINT_COLORS = {
  page: darkGray[100],
  surface: darkGray[200],
  border: darkGray[300],
  spinner: darkGray[700],
  muted: darkGray[600],
  /** 네이버 다크 지도 스타일의 바탕색 */
  map: "#2A2B2E",
  skeletonBase: darkGray[300],
  skeletonHighlight: darkGray[400],
} as const;

/**
 * 토큰 CSS 가 붙기 전에도 보여야 하는 아이콘 색. 인라인 CSS 로 토큰 변수를 미리 정의하는 데
 * 쓴다. 정의가 없으면 svg 의 fill 이 검정이 되어 다크 배경에서 로고 글자가 사라진다.
 */
export const FIRST_PAINT_ICON_COLORS = {
  light: {
    black: palette.gray[800],
    default: palette.gray[600],
    lighten: palette.gray[500],
  },
  dark: {
    black: darkGray[800],
    default: darkGray[600],
    lighten: darkGray[530],
  },
} as const;

const semantic = createGlobalTheme(":root", {
  default: {
    info: palette.blue["300"],
  },
  brand: {
    primary: palette.green["500"],
    symbol: palette.red["300"],
  },
  danger: {
    disabled: palette.red["100"],
    lighten: palette.red["200"],
    default: palette.red["300"],
    darken: palette.red["400"],
  },
  text: {
    title: palette.gray["800"],
    content: palette.gray["700"],
    surface: palette.gray["600"],
    brand: palette.green["500"],
    white: palette.gray["100"],
    error: palette.red["300"],
    assistant: palette.blue["300"],
    disable: palette.gray["500"],
  },
  focus: palette.green["500"],
  icon: {
    primary: palette.green["500"],
    lighten: palette.gray["500"],
    default: palette.gray["600"],
    black: palette.gray["800"],
    bg: palette.gray["200"],
    white: palette.gray["100"],
    error: palette.red["300"],
  },
  border: {
    /** 떠 있는 카드와 구분선의 옅은 선. 배경에 거의 묻힌다. */
    subtle: palette.gray["200"],
    default: palette.gray["300"],
    strong: palette.gray["400"],
    hover: palette.gray["500"],
    error: palette.red["300"],
    focus: palette.green["500"],
    action: palette.gray["700"],
  },
  bg: {
    default: palette.gray["100"],
    surface: palette.gray["200"],
    subtle: palette.gray["300"],
    /** 칩·보조 버튼처럼 배경 위에 얹히는 컨트롤의 바탕 */
    control: palette.gray["200"],
    /** 컨트롤을 누른 바탕, 시트 손잡이 */
    strong: palette.gray["400"],
    active: palette.gray["700"],
    disable: palette.gray["500"],
    brand: {
      default: palette.green["500"],
      disable: palette.green["100"],
      active: palette.green["700"],
    },
  },
});

/**
 * 다크 테마 값. 이름은 색이 아니라 역할을 가리키므로 라이트와 같은 이름을 쓴다.
 *
 * text.white·icon.white 는 초록·빨강처럼 테마와 무관한 색 위에 얹는 흰색이라 뒤집지
 * 않는다. palette 도 고정 색이라 바뀌지 않는다. 테마를 따라야 하는 자리에는 palette
 * 대신 이 토큰을 쓴다.
 */
createGlobalTheme(darkColorSchemeSelector, semantic, {
  default: {
    info: palette.blue["300"],
  },
  brand: {
    primary: palette.green["500"],
    symbol: palette.red["300"],
  },
  danger: {
    disabled: "#4A2526",
    lighten: "#B85050",
    default: palette.red["300"],
    darken: palette.red["400"],
  },
  text: {
    title: darkGray[800],
    content: darkGray[700],
    surface: darkGray[600],
    brand: palette.green["500"],
    white: palette.gray["100"],
    error: palette.red["300"],
    assistant: palette.blue["300"],
    disable: darkGray[550],
  },
  focus: palette.green["500"],
  icon: {
    primary: palette.green["500"],
    lighten: darkGray[530],
    default: darkGray[600],
    black: darkGray[800],
    bg: darkGray[300],
    white: palette.gray["100"],
    error: palette.red["300"],
  },
  border: {
    subtle: darkGray[300],
    default: darkGray[300],
    strong: darkGray[400],
    hover: darkGray[500],
    error: palette.red["300"],
    focus: palette.green["500"],
    action: darkGray[700],
  },
  bg: {
    default: darkGray[200],
    surface: darkGray[100],
    subtle: darkGray[300],
    control: darkGray[300],
    strong: darkGray[400],
    active: darkGray[400],
    disable: darkGray[500],
    brand: {
      default: palette.green["500"],
      disable: "#1B3A26",
      active: palette.green["700"],
    },
  },
});

// 스크롤바와 네이티브 입력도 다크로 그리게 한다.
globalStyle(darkColorSchemeSelector, {
  colorScheme: "dark",
  vars: {
    "--first-paint-surface": DARK_FIRST_PAINT_COLORS.surface,
    "--first-paint-border": DARK_FIRST_PAINT_COLORS.border,
    "--first-paint-spinner": DARK_FIRST_PAINT_COLORS.spinner,
    "--first-paint-muted": DARK_FIRST_PAINT_COLORS.muted,
    "--first-paint-map": DARK_FIRST_PAINT_COLORS.map,
    "--skeleton-base": DARK_FIRST_PAINT_COLORS.skeletonBase,
    "--skeleton-highlight": DARK_FIRST_PAINT_COLORS.skeletonHighlight,
  },
});

export const color = {
  ...semantic,
  palette,
};

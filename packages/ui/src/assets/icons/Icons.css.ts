import { style, styleVariants } from "@vanilla-extract/css";
import { color } from "../../tokens/color/color.css.ts";
import { darkColorSchemeSelector } from "../../tokens/color/color-scheme.ts";

export const iconSvgFixed = style({
  display: "block",
  flexShrink: 0,
});

/** 핀·로고·가방 아이콘의 뚫린 안쪽. 라이트는 바탕이 비치고, 다크에서는 흰색을 채워 모양을 살린다. */
export const iconInner = style({
  fill: "transparent",
  selectors: {
    [`${darkColorSchemeSelector} &`]: { fill: color.icon.white },
  },
});

export const brandSymbolRoot = style({
  position: "relative",
  display: "block",
  width: "100%",
  height: "100%",
});

export const brandSymbolBase = style({
  display: "block",
  position: "absolute",
  inset: 0,
});

export const circleBoxRoot = style({
  borderRadius: "9999px",
  backgroundColor: color.bg.subtle,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  position: "relative",
});

export const circleBoxSize = styleVariants({
  24: {
    width: "24px",
    height: "24px",
  },
  32: {
    width: "32px",
    height: "32px",
  },
  48: {
    width: "48px",
    height: "48px",
  },
});

export const circleBoxContent = style({
  width: "100%",
  height: "100%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
});

export const circleBoxGlyph = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "24px",
  height: "24px",
  flexShrink: 0,
});

export const circleBoxGlyph20 = style([
  circleBoxGlyph,
  {
    width: "20px",
    height: "20px",
  },
]);

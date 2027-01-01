import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

/** 핀 안쪽은 지도 위 핀처럼 다크에서도 희게 둔다. */
export const markerBackground = style({
  fill: vars.color.bg.surface,
  selectors: {
    [`${darkColorSchemeSelector} &`]: { fill: vars.color.icon.white },
  },
});

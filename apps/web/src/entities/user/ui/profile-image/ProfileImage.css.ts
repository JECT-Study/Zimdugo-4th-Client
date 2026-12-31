import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import { vars } from "@repo/ui/vars";
import { style, styleVariants } from "@vanilla-extract/css";

export const profileImageContainer = style({
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: vars.radius.max,
  boxShadow: "0 3px 12px 0 rgba(22, 24, 28, 0.12)",
  selectors: {
    [`${darkColorSchemeSelector} &`]: {
      boxShadow: vars.shadow[1],
    },
  },
  overflow: "hidden",
  flexShrink: 0,
});

export const profileImagePlaceholderTone = styleVariants({
  default: {
    backgroundColor: vars.color.bg.default,
    selectors: {
      // 다크에서는 그림자가 보이지 않아 화면 바탕과 구분되는 색을 깐다.
      [`${darkColorSchemeSelector} &`]: {
        backgroundColor: vars.color.bg.subtle,
      },
    },
  },
  guest: {
    backgroundColor: vars.color.bg.subtle,
  },
});

export const profileImageContent = style({
  width: "100%",
  height: "100%",
  objectFit: "cover",
  position: "absolute",
  top: 0,
  left: 0,
});

export const profileImageIcon = style({
  width: "22px",
  height: "22px",
});

import { createGlobalTheme } from "@vanilla-extract/css";
import { darkColorSchemeSelector } from "../color/color-scheme.ts";

const scale = {
  1: "0px 2px 8px 0 rgba(22, 24, 28, 0.12)",
  2: "0px 4px 16px 0 rgba(22, 24, 28, 0.16)",
  3: "0px 8px 40px 0 rgba(22, 24, 28, 0.24)",
} as const;

const theme = createGlobalTheme(":root", { shadow: scale });

/** 어두운 바탕에서는 옅은 그림자가 보이지 않아 더 진하게 둔다. */
createGlobalTheme(darkColorSchemeSelector, theme, {
  shadow: {
    1: "0px 2px 8px 0 rgba(0, 0, 0, 0.40)",
    2: "0px 4px 16px 0 rgba(0, 0, 0, 0.48)",
    3: "0px 8px 40px 0 rgba(0, 0, 0, 0.60)",
  },
});

export const shadow = {
  ...theme.shadow,
  scale,
};

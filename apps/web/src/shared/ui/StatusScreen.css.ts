import {
  desktopLayoutSelector,
  desktopMediaQuery,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

export const root = style({
  display: "flex",
  flex: 1,
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  minHeight: "100%",
  padding: "24px",
  boxSizing: "border-box",
  backgroundColor: vars.color.bg.default,
  "@media": {
    /*
     * 데스크톱은 지도가 화면 전체를 쓴다. 안내만 모바일 열 폭으로 좁아지지 않도록 앱 틀을
     * 벗어나 화면을 채운다. 렌더 중 난 오류는 라우트 매치에 남지 않아 틀 쪽에서 가려낼 수
     * 없으므로 안내 화면이 직접 채운다.
     */
    [desktopMediaQuery]: {
      selectors: {
        [desktopLayoutSelector]: {
          position: "fixed",
          inset: 0,
        },
      },
    },
  },
});

export const content = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "40px",
  width: "100%",
  maxWidth: "320px",
});

export const message = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "12px",
  textAlign: "center",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

export const heading = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "4px",
});

export const code = style({
  margin: 0,
  color: vars.color.text.title,
  fontSize: "48px",
  fontWeight: 600,
});

export const texts = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "8px",
});

export const title = style({
  margin: 0,
  color: vars.color.text.title,
  fontSize: "16px",
  fontWeight: 600,
});

export const description = style({
  margin: 0,
  color: vars.color.text.surface,
  fontSize: "14px",
});

export const actions = style({
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  width: "100%",
});

const action = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  minHeight: "40px",
  padding: "8px 24px",
  boxSizing: "border-box",
  border: 0,
  borderRadius: "8px",
  fontSize: "16px",
  fontWeight: 600,
  textDecoration: "none",
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.bg.default}, 0 0 0 4px ${vars.color.focus}`,
    },
  },
});

export const primaryAction = style([
  action,
  {
    backgroundColor: vars.color.palette.green[500],
    color: "white",
  },
]);

export const secondaryAction = style([
  action,
  {
    backgroundColor: "transparent",
    color: vars.color.text.surface,
  },
]);

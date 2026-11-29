import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

/*
 * 데스크톱 지도 위에 띄우는 큰 모달(설정·로그인)의 공통 틀.
 * 두 모달이 같은 크기·같은 딤이어야 오갈 때 화면이 튀지 않는다.
 */
const MODAL_WIDTH = "640px";
const MODAL_HEIGHT = "520px";
/** 화면이 낮을 때 모달 위아래에 남길 여백의 합 */
const MODAL_VERTICAL_GUTTER = "64px";

export const desktopModalOverlay = style({
  position: "fixed",
  inset: 0,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  backgroundColor: "rgba(0, 0, 0, 0.4)",
  // 확인 팝업(Popup)과 같은 층. 팝업은 늦게 열려 DOM 뒤쪽에 붙으므로 그 위에 그려진다.
  zIndex: vars.zIndex.modal,
});

export const desktopModalDialog = style({
  display: "flex",
  width: MODAL_WIDTH,
  height: `min(${MODAL_HEIGHT}, calc(100dvh - ${MODAL_VERTICAL_GUTTER}))`,
  overflow: "hidden",
  backgroundColor: vars.color.bg.default,
  borderRadius: vars.layout.desktopPanelRadius,
  boxShadow: vars.shadow[3],
  outline: "none",
});

export const desktopModalIconButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "36px",
  height: "36px",
  padding: 0,
  border: 0,
  borderRadius: vars.radius.max,
  background: "transparent",
  color: vars.color.icon.default,
  cursor: "pointer",
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.focus}`,
      outlineOffset: "-2px",
    },
  },
});

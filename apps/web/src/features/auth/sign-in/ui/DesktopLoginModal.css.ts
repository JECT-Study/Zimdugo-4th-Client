import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

/** 모달 안 배치. 위아래 비율은 모바일 로그인 화면(로고 위 80px, 버튼 아래 60px)을 따른다. */
export const content = style({
  position: "relative",
  display: "flex",
  flex: 1,
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.spacing[24],
  minHeight: 0,
  padding: "80px 0 60px",
  boxSizing: "border-box",
  // 창이 낮아 모달이 520px 보다 작아지면 버튼이 카드 밖으로 잘린다. 카드는 넘치는
  // 것을 숨기므로(모서리), 이 칸이 스스로 스크롤해 모든 버튼에 닿게 한다.
  overflowY: "auto",
  overscrollBehavior: "contain",
});

export const closeButton = style({
  position: "absolute",
  top: vars.spacing[12],
  right: vars.spacing[12],
});

export const logo = style({
  flexShrink: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "20px",
  width: "158px",
});

/**
 * 모바일 로그인 화면과 같은 버튼 폭.
 *
 * width 가 아니라 max-width 로 준다. 스택은 자기 스타일에 width: 100% 를 두고 있어,
 * 같은 무게의 width 를 덧대면 CSS 가 붙는 순서에 따라 이기고 지는 것이 갈린다.
 * max-width 는 스택이 쓰지 않는 속성이라 순서와 상관없이 걸린다.
 */
export const loginStack = style({
  flexShrink: 0,
  maxWidth: "313px",
});

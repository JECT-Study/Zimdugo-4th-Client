import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

const interactiveRow = {
  width: "100%",
  padding: 0,
  border: 0,
  background: "transparent",
  color: "inherit",
  textAlign: "left",
  cursor: "pointer",
  outline: "none",
  selectors: {
    // 고대비 모드는 배경색을 지운다. 그때만 보이는 투명 테두리로 포커스를 남긴다.
    "&[data-focus-visible]": {
      outline: "2px solid transparent",
    },
  },
} as const;

/**
 * 결과 줄의 hover·포커스·선택 배경. 셋이 색만 다르고 모양은 같다.
 *
 * 배경은 줄이 아니라 패널 폭 전체에 깔린다. 줄 자체를 넓히면 안의 내용이 밀리므로 뒤에
 * 한 겹을 따로 둔다. 바깥으로 나가는 20px 는 목록 스크롤 영역의 양옆 여백과 같은 값이다.
 *
 * 뒤에 적은 것이 이긴다. 상세가 열린 줄은 포커스가 있어도 선택 색만 보인다.
 * 줄 안의 즐겨찾기 버튼에는 반응하지 않도록 항목 버튼만 본다.
 */
const highlightableRow = style({
  position: "relative",
  selectors: {
    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      left: `calc(${vars.spacing[20]} * -1)`,
      right: `calc(${vars.spacing[20]} * -1)`,
      zIndex: -1,
    },
    "&:has(> [data-search-option][data-hovered])::before": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:has(> [data-search-option][data-focus-visible])::before": {
      backgroundColor: vars.color.bg.subtle,
    },
    "&:has(> [data-search-option][aria-current])::before": {
      backgroundColor: vars.color.bg.brand.disable,
    },
  },
});

export const accordionGroup = style({
  width: "100%",
  // 줄 배경(zIndex -1)을 가두되, 장소를 잇는 세로줄보다는 아래에 깔리게 한다.
  isolation: "isolate",
});

export const accordionChildren = style({
  display: "flex",
  flexDirection: "column",
  width: `calc(100% - ${vars.spacing[20]})`,
  marginLeft: vars.spacing[20],
  borderLeft: `1px solid ${vars.color.border.default}`,
});

export const placeRow = style([
  highlightableRow,
  {
    display: "flex",
    alignItems: "center",
    width: "100%",
    minHeight: "55px",
    padding: `${vars.spacing[8]} 0`,
    boxSizing: "border-box",
  },
]);

export const placeMain = style({
  ...interactiveRow,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.spacing[12],
});

export const lockerRow = style([
  highlightableRow,
  {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    width: "100%",
    minHeight: "73px",
    padding: `${vars.spacing[8]} 0`,
    boxSizing: "border-box",
    gap: vars.spacing[12],
  },
]);

export const nestedLockerRow = style({
  paddingLeft: `calc(${vars.spacing[20]} + ${vars.spacing[8]})`,
  selectors: {
    // 들여쓰기(20px)와 세로줄(1px)만큼 더 나가야 패널 왼쪽 끝에 닿는다.
    "&::before": {
      left: `calc(${vars.spacing[20]} * -2 - 1px)`,
    },
  },
});

export const nestedLockerBullet = style({
  position: "absolute",
  top: "25px",
  left: "-4px",
  width: "7px",
  height: "7px",
  border: `1px solid ${vars.color.palette.green[500]}`,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  boxSizing: "border-box",
});

export const lockerMain = style({
  ...interactiveRow,
  minWidth: 0,
  flex: 1,
  overflow: "hidden",
});

export const resultContent = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.spacing[8],
  minWidth: 0,
  flex: 1,
});

export const placeResultContent = style({
  alignItems: "center",
});

export const resultTextColumn = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  justifyContent: "center",
  gap: vars.spacing[4],
  minWidth: 0,
  flex: 1,
});

export const titleText = style({
  width: "100%",
  overflow: "hidden",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[16],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

export const placeTitleText = style({
  width: "100%",
  minWidth: 0,
  overflowWrap: "anywhere",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[16],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1.25,
  whiteSpace: "normal",
});

export const detailMetaRow = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[8],
  width: "100%",
  minWidth: 0,
  color: vars.color.text.content,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
});

export const categoryText = style({
  color: vars.color.text.disable,
});

export const updatedText = style({
  minWidth: 0,
  overflow: "hidden",
  color: vars.color.text.disable,
  textOverflow: "ellipsis",
});

export const addressText = style({
  minWidth: 0,
  overflow: "hidden",
  color: vars.color.text.surface,
  textOverflow: "ellipsis",
});

export const metaDot = style({
  flexShrink: 0,
  color: vars.color.text.disable,
});

export const markerBadge = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "40px",
  height: "40px",
  flexShrink: 0,
});

export const arrowSlot = style({
  display: "inline-flex",
  flexShrink: 0,
  transition: "transform 160ms ease",
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      transition: "none",
    },
  },
});

export const arrowExpanded = style({
  transform: "rotate(180deg)",
});

export const favoriteBtn = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "24px",
  height: "24px",
  flexShrink: 0,
  padding: 0,
  border: 0,
  borderRadius: "6px",
  background: "transparent",
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&[data-hovered]": {
      backgroundColor: vars.color.bg.surface,
    },
    "&[data-focus-visible]": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
});

export const recentRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",
  minHeight: "32px",
  padding: `4px ${vars.spacing[20]}`,
  boxSizing: "border-box",
  outline: "none",
  selectors: {
    // 줄 안의 삭제 버튼이 아니라 검색어 자체에 올렸을 때만 줄을 칠한다.
    "&:has(> [data-search-option][data-hovered])": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:has(> [data-search-option][data-focus-visible])": {
      backgroundColor: vars.color.bg.subtle,
    },
  },
});

export const recentLeft = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[8],
  minWidth: 0,
  flex: 1,
  padding: 0,
  border: "none",
  background: "transparent",
  color: "inherit",
  textAlign: "left",
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&[data-focus-visible]": {
      outline: "2px solid transparent",
    },
  },
});

export const recentIconSlot = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "40px",
  height: "40px",
  flexShrink: 0,
});

export const recentTextCol = style({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

export const recentLabel = style({
  overflow: "hidden",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

export const recentRight = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[8],
  flexShrink: 0,
});

export const recentDate = style({
  color: vars.color.text.disable,
  fontSize: vars.typography.fontSize[12],
  selectors: {
    // 다크에서 포커스된 줄은 바탕이 밝아져 옅은 글자의 대비가 4.5:1 아래로 떨어진다.
    [`${darkColorSchemeSelector} ${recentRow}:has(> [data-search-option][data-focus-visible]) &`]:
      {
        color: vars.color.text.surface,
      },
  },
});

export const removeBtn = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "20px",
  height: "20px",
  padding: 0,
  border: "none",
  background: "transparent",
  color: vars.color.text.disable,
  cursor: "pointer",
});

export const closedOpacity = style({
  opacity: 0.5,
});

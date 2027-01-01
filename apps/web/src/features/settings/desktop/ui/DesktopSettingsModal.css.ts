import { vars } from "@repo/ui/vars";
import { style } from "@vanilla-extract/css";

// 모달 틀(딤·카드·아이콘 버튼)은 로그인 모달과 같이 쓴다.
export {
  desktopModalDialog as dialog,
  desktopModalIconButton as iconButton,
  desktopModalOverlay as overlay,
} from "#/shared/ui/desktop-modal.css.ts";

const NAV_WIDTH = "220px";

// ─── 왼쪽 메뉴 ─────────────────────────────────────────────────

export const nav = style({
  display: "flex",
  flexDirection: "column",
  flexShrink: 0,
  width: NAV_WIDTH,
  padding: `${vars.spacing[16]} 10px`,
  borderRight: `1px solid ${vars.color.border.subtle}`,
  boxSizing: "border-box",
  overflowY: "auto",
});

/**
 * 메뉴 맨 위 "설정". 굵게 하지 않는다. 모바일은 한 화면에 굵은 제목이 머리글 하나라,
 * 오른쪽 칸 제목(모바일 머리글에 해당)만 굵게 둔다.
 */
export const navTitle = style({
  margin: 0,
  padding: `${vars.spacing[4]} 10px ${vars.spacing[12]}`,
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[16],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "1.4",
});

export const navGroupLabel = style({
  margin: `14px 10px ${vars.spacing[4]}`,
  color: vars.color.text.disable,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "1.4",
});

export const navList = style({
  display: "flex",
  flexDirection: "column",
  gap: "2px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const navItem = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.spacing[8],
  width: "100%",
  minHeight: "36px",
  padding: "0 10px",
  border: 0,
  borderRadius: vars.radius[8],
  background: "transparent",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "1.4",
  textAlign: "left",
  cursor: "pointer",
  boxSizing: "border-box",
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.focus}`,
      outlineOffset: "-2px",
    },
    // 고른 항목은 배경으로만 표시한다. 글씨 색·굵기는 다른 항목과 같다.
    '&[aria-current="page"]': {
      backgroundColor: vars.color.bg.brand.disable,
    },
  },
});

export const navItemValue = style({
  flexShrink: 0,
  color: vars.color.text.surface,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
});

export const navProfileItem = style({
  justifyContent: "flex-start",
  gap: "10px",
  minHeight: "56px",
});

export const navProfileText = style({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

export const navProfileEmail = style({
  overflow: "hidden",
  color: vars.color.text.surface,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const navVersion = style({
  marginTop: "auto",
  padding: `${vars.spacing[16]} 10px 0`,
  color: vars.color.text.disable,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
});

// ─── 오른쪽 하위 페이지 ────────────────────────────────────────

export const pane = style({
  display: "flex",
  flex: 1,
  flexDirection: "column",
  minWidth: 0,
});

export const paneHeader = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[4],
  flexShrink: 0,
  height: "56px",
  padding: `0 ${vars.spacing[12]} 0 ${vars.spacing[24]}`,
  borderBottom: `1px solid ${vars.color.border.subtle}`,
  boxSizing: "border-box",
});

export const paneHeaderWithBack = style({
  paddingLeft: vars.spacing[12],
});

export const paneTitle = style({
  flex: 1,
  minWidth: 0,
  margin: 0,
  overflow: "hidden",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[16],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: "1.4",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const paneBody = style({
  flex: 1,
  minHeight: 0,
  padding: `20px ${vars.spacing[24]} ${vars.spacing[24]}`,
  overflowY: "auto",
  overscrollBehavior: "contain",
  boxSizing: "border-box",
});

/** 서비스 안내 본문의 모바일 여백(아래 300px 등)을 모달 칸에 맞게 걷어 낸다. */
export const serviceGuideContent = style({
  selectors: {
    [`${paneBody} &`]: {
      padding: `${vars.spacing[8]} 0 ${vars.spacing[8]}`,
    },
  },
});

/** 제보 상세 본문의 묶음 사이 간격. 모바일 바텀시트 본문과 같다. */
export const reportDetail = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[20],
});

// ─── 내 정보 ──────────────────────────────────────────────────

export const profileSummary = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[16],
  padding: `${vars.spacing[8]} 0 ${vars.spacing[24]}`,
});

export const profileSummaryText = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[4],
  minWidth: 0,
});

/** 모바일 설정의 이메일(emailText)과 같은 크기·굵기. 데스크톱이라고 강조하지 않는다. */
export const profileEmail = style({
  overflow: "hidden",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "1.4",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const profileProviders = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.spacing[4],
});

export const profileRows = style({
  display: "flex",
  flexDirection: "column",
});

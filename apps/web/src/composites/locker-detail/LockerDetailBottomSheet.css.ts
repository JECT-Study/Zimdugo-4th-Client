import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import {
  compactDeviceSelector,
  layoutScale,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { globalStyle, keyframes, style } from "@vanilla-extract/css";

export const sheetColumn = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  height: "100%",
  minHeight: 0,
  padding: `${vars.spacing[8]} ${vars.spacing[16]} 0`,
});

/**
 * contentStack 의 세로 간격.
 * 콘텐츠에 빠져 있는 항목을 더해 full 높이를 보정할 때 이 값도 함께 쓴다.
 */
export const CONTENT_STACK_GAP_PX = Number.parseFloat(vars.spacing.scale[8]);

export const contentStack = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[8],
  width: "100%",
  minHeight: 0,
});

export const loadingContent = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[16],
  width: "100%",
  padding: `${vars.spacing[8]} ${vars.spacing[4]} ${vars.spacing[24]}`,
  boxSizing: "border-box",
});

export const loadingSummary = style({
  display: "flex",
  gap: vars.spacing[8],
  width: "100%",
});

export const loadingTextStack = style({
  display: "flex",
  flex: 1,
  minWidth: 0,
  flexDirection: "column",
  gap: vars.spacing[8],
});

export const loadingDetailList = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[12],
  width: "100%",
});

export const loadingDetailRow = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.spacing[12],
  width: "100%",
});

export const loadingActionRow = style({
  display: "flex",
  gap: vars.spacing[8],
  width: "100%",
});

export const detailHeader = style({
  display: "flex",
  alignItems: "center",
  width: "100%",
  height: "32px",
});

export const backButton = style({
  width: "32px",
  minWidth: "32px",
  height: "32px",
  padding: 0,
  alignSelf: "start",
  flexShrink: 0,
  color: vars.color.text.title,
});

export const backIcon = style({
  flexShrink: 0,
});

export const fullContentScroll = style({
  flex: 1,
  minHeight: 0,
  overflowY: "hidden",
  overflowX: "hidden",
  paddingBottom: vars.spacing[24],
  overscrollBehavior: "contain",
  scrollbarWidth: "none",
  selectors: {
    "&::-webkit-scrollbar": {
      display: "none",
    },
  },
});

export const fullContentScrollEnabled = style({
  overflowY: "auto",
  WebkitOverflowScrolling: "touch",
});

export const summarySection = style({
  position: "sticky",
  top: 0,
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  width: "100%",
  backgroundColor: vars.color.bg.default,
});

export const summaryRow = style({
  display: "flex",
  gap: vars.spacing[8],
  alignItems: "start",
  width: "100%",
  padding: `${vars.spacing[8]} ${vars.spacing[4]}`,
  boxSizing: "border-box",
});

export const realtimeAvailabilityDivider = style({
  width: `calc(100% + (${vars.spacing[16]} * 2))`,
  height: "1px",
  margin: `0 -${vars.spacing[16]}`,
  border: 0,
  padding: 0,
  flexShrink: 0,
  backgroundColor: vars.color.border.default,
});

/**
 * 시트 위에 뜨는 실시간 카드의 자리.
 *
 * 카드를 화면 왼쪽에서 재면 시트와 가로로 어긋난다. 시트(BottomSheetFrame)는
 * 앱 열 폭(430/480px)으로 가운데 놓이는데, 지도 화면은 데스크톱에서 화면 전체를
 * 쓰기 때문이다. 그래서 이 자리를 시트와 같은 폭·같은 가운데 정렬로 깔고, 카드는
 * 그 안에서 시트 안쪽 여백(16px)만큼 들여 놓는다. 어느 폭에서든 시트 왼쪽 위에 붙는다.
 */
export const realtimeStatusCardOverlay = style({
  position: "absolute",
  left: 0,
  right: 0,
  zIndex: vars.zIndex.bottomSheet,
  display: "flex",
  justifyContent: "flex-start",
  width: "100%",
  maxWidth: vars.layout.appMaxWidth,
  margin: "0 auto",
  paddingLeft: vars.spacing[16],
  boxSizing: "border-box",
  pointerEvents: "none",
  selectors: {
    /*
     * 이 자리는 지도 화면(pageWrapper)의 직계 자식이라 `pageWrapper > *` 의
     * pointerEvents: auto 를 받는다. 그대로 두면 카드 옆 빈 자리까지 지도 조작을
     * 막으므로 명시도를 한 단계 올려 투명한 부분은 지나가게 한다. 카드 자체는
     * 예전처럼 아래 globalStyle 로 다시 받는다.
     */
    "&&": {
      pointerEvents: "none",
    },
    [compactDeviceSelector]: {
      maxWidth: "100%",
    },
  },
  "@media": {
    [`screen and (min-width: ${layoutScale.tabletBreakpoint})`]: {
      maxWidth: vars.layout.tabletAppMaxWidth,
      selectors: {
        [compactDeviceSelector]: {
          maxWidth: "100%",
        },
      },
    },
  },
});

globalStyle(`${realtimeStatusCardOverlay} > *`, {
  pointerEvents: "auto",
});

export const summaryTextColumn = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[4],
  minWidth: 0,
  flex: 1,
  paddingRight: 0,
});

/** 타이머를 걸면 배지가 새로 생긴다. 갑자기 나타나면 바뀐 줄 모르고 지나친다. */
const timerBadgeAppear = keyframes({
  from: { opacity: 0, transform: "translateY(2px) scale(0.94)" },
  to: { opacity: 1, transform: "none" },
});

export const timerInUseBadge = style({
  animation: `${timerBadgeAppear} 0.24s ease-out`,
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  alignSelf: "flex-start",
  height: "18px",
  padding: `0 ${vars.spacing[8]}`,
  borderRadius: vars.radius[4],
  backgroundColor: vars.color.danger.disabled,
  color: vars.color.palette.red[400],
  selectors: {
    [`${darkColorSchemeSelector} &`]: {
      color: vars.color.palette.red[200],
    },
  },
  fontSize: "10px",
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1,
  whiteSpace: "nowrap",
});

export const titleControlRow = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.spacing[4],
  width: "100%",
  minWidth: 0,
});

export const lockerTitle = style({
  overflow: "hidden",
  flex: 1,
  minWidth: 0,
  margin: 0,
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[16],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
});

export const lockerTitleExpanded = style({
  overflow: "visible",
  whiteSpace: "normal",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

export const titleExpandButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "24px",
  height: "24px",
  padding: 0,
  flexShrink: 0,
  border: 0,
  borderRadius: vars.radius[4],
  background: "transparent",
  color: vars.color.text.disable,
  cursor: "pointer",
});

export const titleExpandIcon = style({
  transform: "rotate(-90deg) scale(0.72)",
  transition: "transform 160ms ease",
});

export const titleExpandIconExpanded = style({
  transform: "rotate(90deg) scale(0.72)",
});

export const metaRow = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[8],
  minWidth: 0,
  overflow: "hidden",
  color: vars.color.text.disable,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: "18px",
});

export const metaIconText = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.spacing[4],
  minWidth: 0,
});

export const metaIcon = style({
  width: "14px",
  height: "14px",
  flexShrink: 0,
});

export const metaTruncatedText = style({
  minWidth: 0,
  flex: "1 1 auto",
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

export const distanceRow = style({
  color: vars.color.text.surface,
});

export const metaDot = style({
  width: "2px",
  height: "2px",
  flexShrink: 0,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.text.disable,
});

/**
 * 홈 헤더의 원형 버튼과 같은 결로 맞춘다. 회색 원(CircleBox) 대신 흰 원에 그림자를
 * 얹어 띄우고, 포커스 링도 헤더와 동일하게 준다.
 *
 * 그림자는 헤더 프로필 버튼(IconHomeProfile32)과 같은 shadow[2] 를 쓴다. 시트 배경도
 * 흰색이라 한 단계 옅은 shadow[1] 로는 원의 경계가 거의 드러나지 않는다.
 *
 * 원 32px·아이콘 24px 은 그대로다. 원을 버튼이 그리게 되면서 아이콘은 원을 품지 않는
 * 24px 글리프(IconMore24·IconX24)를 쓴다. 같은 글리프라 모양은 달라지지 않는다.
 */
export const summaryIconButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "32px",
  height: "32px",
  padding: 0,
  alignSelf: "start",
  flexShrink: 0,
  border: 0,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  boxShadow: vars.shadow[2],
  cursor: "pointer",
  outline: "none",
  selectors: {
    // 다크에서는 그림자만으로 시트와 구분되지 않아 원의 바탕을 한 단계 밝힌다.
    [`${darkColorSchemeSelector} &`]: {
      backgroundColor: vars.color.bg.control,
    },
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
  },
});

export const summaryActions = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.spacing[12],
  flexShrink: 0,
});

export const primaryActionButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  height: "32px",
  minWidth: 0,
  flex: 1,
  padding: `0 ${vars.spacing[16]}`,
  border: 0,
  borderRadius: vars.radius[8],
  backgroundColor: vars.color.palette.green[700],
  color: vars.color.text.white,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  cursor: "pointer",
});

export const fullDetailList = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[12],
  width: "100%",
});

export const detailItem = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
});

export const detailItemContent = style({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  width: "100%",
  padding: `${vars.spacing[8]} ${vars.spacing[4]}`,
  boxSizing: "border-box",
});

export const detailLeading = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.spacing[16],
  minWidth: 0,
  flex: 1,
});

export const detailIcon = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "24px",
  height: "24px",
  flexShrink: 0,
  color: vars.color.text.surface,
});

export const detailIconNeutral = style({});

globalStyle(`${detailIconNeutral} svg path`, {
  fill: vars.color.text.surface,
});

export const detailTextColumn = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[4],
  minWidth: 0,
  flex: 1,
});

export const detailTitle = style({
  overflow: "hidden",
  color: vars.color.text.title,
  fontSize: vars.typography.fontSize[14],
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

export const detailTitleMultiline = style({
  overflow: "visible",
  whiteSpace: "normal",
  textOverflow: "clip",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

export const detailDescription = style({
  overflow: "hidden",
  color: vars.color.text.content,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
});

export const detailDescriptionMultiline = style({
  overflow: "visible",
  whiteSpace: "normal",
  textOverflow: "clip",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

/** 제목과 그 옆 동작을 한 줄에 둔다. 주소가 여러 줄이어도 버튼은 첫 줄에 붙는다. */
export const detailTitleRow = style({
  display: "flex",
  alignItems: "flex-start",
  gap: vars.spacing[4],
  minWidth: 0,
});

export const detailCopyButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "20px",
  height: "20px",
  padding: 0,
  flexShrink: 0,
  border: 0,
  borderRadius: vars.radius[4],
  background: "transparent",
  color: vars.color.text.disable,
  cursor: "pointer",
  selectors: {
    "&:hover": {
      color: vars.color.text.title,
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.focus}`,
      outlineOffset: "1px",
    },
  },
});

export const detailTrailing = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  gap: vars.spacing[4],
  flexShrink: 0,
  paddingLeft: vars.spacing[12],
  color: vars.color.text.disable,
  fontSize: vars.typography.fontSize[12],
  fontWeight: vars.typography.fontWeight.Medium,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
});

/**
 * 스크롤 밖에 고정되는 액션 영역.
 *
 * `sheetColumn` 의 아래 패딩이 0 이라 홈 인디케이터에 버튼이 물렸다. 여기서
 * 세이프 에어리어를 확보한다.
 *
 * 시트는 전체 높이를 갖고 아래로 밀려 있는 구조라, 이 영역은 시트 아랫변이 곧
 * 화면 아랫변인 full 에서만 보인다. 하프·미니에서도 보이게 하려면 스냅 높이를
 * 함께 바꿔야 해서 별도로 다룬다.
 */
export const actionFooter = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.spacing[16],
  flexShrink: 0,
  width: "100%",
  paddingBottom: `calc(env(safe-area-inset-bottom, 0px) + ${vars.spacing[16]})`,
});

export const actionDivider = style({
  position: "relative",
  width: `calc(100% + (${vars.spacing[16]} * 2))`,
  height: "1px",
  margin: `0 -${vars.spacing[16]}`,
  flexShrink: 0,
  selectors: {
    "&::before": {
      position: "absolute",
      top: 0,
      right: 0,
      left: 0,
      height: "1px",
      backgroundColor: vars.color.palette.gray[500],
      content: '""',
      transform: "scaleY(0.5)",
      transformOrigin: "top",
    },
    [`${darkColorSchemeSelector} &::before`]: {
      backgroundColor: vars.color.border.strong,
    },
  },
});

/** 타이머와 길찾기를 나란히 놓는다. 세로로 쌓으면 하프 시트에 들어가지 않는다. */
export const actionRow = style({
  display: "flex",
  alignItems: "center",
  gap: vars.spacing[12],
  width: "100%",
});

export const fullPrimaryActionButton = style({
  height: "46px",
  flex: 1,
  minWidth: 0,
  gap: vars.spacing[8],
  borderRadius: vars.radius[8],
  fontSize: "15px",
});

export const timerActionButton = style({
  height: "46px",
  flex: 1,
  minWidth: 0,
  gap: vars.spacing[8],
  borderWidth: "1.5px",
  borderRadius: vars.radius[8],
  borderColor: "#0DA345",
  backgroundColor: vars.color.bg.default,
  color: "#0A8C38",
  fontSize: vars.typography.fontSize[14],
  selectors: {
    "&[data-hovered]": {
      borderColor: vars.color.palette.green[600],
      backgroundColor: vars.color.palette.green[100],
      color: vars.color.palette.green[700],
    },
    "&[data-pressed]": {
      borderColor: vars.color.palette.green[700],
      backgroundColor: vars.color.palette.green[200],
      color: vars.color.palette.green[700],
    },
    [`${darkColorSchemeSelector} &`]: {
      borderColor: vars.color.brand.primary,
      color: vars.color.text.brand,
    },
    [`${darkColorSchemeSelector} &[data-hovered], ${darkColorSchemeSelector} &[data-pressed]`]:
      {
        borderColor: vars.color.brand.primary,
        backgroundColor: vars.color.bg.brand.disable,
        color: vars.color.text.brand,
      },
  },
});

/**
 * 타이머가 걸린 직후 버튼에서 한 번 번지는 고리.
 *
 * 반복하지 않는다. 시트에 계속 떠 있는 요소라 무한히 움직이면 읽기를 방해한다.
 * 상태가 바뀐 순간에만 눈길을 끌면 된다.
 */
const timerRunningPulse = keyframes({
  "0%": { boxShadow: "0 0 0 0 rgba(13, 163, 69, 0.32)" },
  "70%": { boxShadow: "0 0 0 8px rgba(13, 163, 69, 0)" },
  "100%": { boxShadow: "0 0 0 0 rgba(13, 163, 69, 0)" },
});

export const timerActionButtonRunning = style({
  animation: `${timerRunningPulse} 1.4s ease-out 2`,
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },
});

export const actionIcon = style({
  width: "20px",
  height: "20px",
  flexShrink: 0,
});

/*
 * 데스크톱 패널 변형.
 *
 * 끌어올리는 시트가 아니라 늘 다 보이는 카드라, 시트 아래 고정 버튼 대신 요약 아래에
 * 동작 칩 줄을 두고 더보기 메뉴 대신 ☆·✕ 를 요약 오른쪽에 바로 놓는다(Figma
 * 데스크톱 9). 안쪽 여백은 왼쪽 패널들과 같은 20px 이다.
 */
const PANEL_INLINE_PADDING = vars.spacing[20];

export const panelColumn = style({
  padding: `${vars.spacing[16]} ${PANEL_INLINE_PADDING} 0`,
});

globalStyle(`${panelColumn} ${realtimeAvailabilityDivider}`, {
  width: `calc(100% + (${PANEL_INLINE_PADDING} * 2))`,
  margin: `0 calc(${PANEL_INLINE_PADDING} * -1)`,
});

export const panelIconButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "40px",
  height: "40px",
  padding: 0,
  border: `1px solid ${vars.color.border.default}`,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  color: vars.color.icon.lighten,
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
    "&[aria-pressed='true']": {
      color: vars.color.icon.primary,
    },
  },
});

globalStyle(`${panelIconButton} svg`, {
  width: "20px",
  height: "20px",
});

export const panelActionRow = style({
  display: "flex",
  flexWrap: "wrap",
  gap: vars.spacing[8],
  padding: `${vars.spacing[4]} 0 ${vars.spacing[8]}`,
});

export const panelActionChip = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  height: "36px",
  padding: `0 ${vars.spacing[12]}`,
  border: `1px solid ${vars.color.border.default}`,
  borderRadius: vars.radius.max,
  backgroundColor: vars.color.bg.default,
  color: vars.color.text.content,
  fontSize: "13px",
  fontWeight: vars.typography.fontWeight.SemiBold,
  lineHeight: 1,
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.bg.surface,
    },
    "&:focus-visible": {
      boxShadow: `0 0 0 2px ${vars.color.focus}`,
    },
    // 신고하기처럼 칩이 연 창이 떠 있는 동안은 연 칩을 브랜드색으로 표시한다.
    "&[aria-expanded='true']": {
      borderColor: vars.color.border.focus,
      backgroundColor: vars.color.bg.brand.disable,
      color: vars.color.bg.brand.active,
    },
    [`${darkColorSchemeSelector} &[aria-expanded='true']`]: {
      color: vars.color.text.brand,
    },
  },
});

globalStyle(`${panelActionChip} svg`, {
  width: "16px",
  height: "16px",
  flexShrink: 0,
  color: vars.color.icon.lighten,
});

globalStyle(`${panelActionChip}[aria-expanded='true'] svg`, {
  color: "currentColor",
});

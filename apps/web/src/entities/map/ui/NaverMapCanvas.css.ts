import {
  desktopLayoutFlagSelector,
  desktopMediaQuery,
} from "@repo/ui/tokens/layout/layout.css";
import { vars } from "@repo/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";

export const root = style({
  position: "relative",
  flex: 1,
  isolation: "isolate",
  overflow: "hidden",
  width: "100%",
  height: "100%",
  minHeight: "100%",
  minWidth: 0,
  minBlockSize: 0,
  backgroundColor: vars.color.bg.surface,
});

/**
 * 네이버 SDK 가 차지하는 상자. 크기는 여기서 정하지 않는다.
 *
 * `NaverMapCanvas` 가 바깥 section 크기를 재서 px 로 넣는다. 퍼센트로 두면
 * iOS 가 회전 중 뷰포트를 여러 번 바꿀 때 이 상자만 크기를 다시 계산받지
 * 못해 지도가 이전 방향 크기로 잘렸다. `position` 도 두지 않는다. SDK 가
 * 인라인으로 `relative` 를 넣는다.
 */
export const canvas = style({
  zIndex: 0,
  backgroundColor: vars.color.bg.default,
});

/**
 * 축척이 들어 있는 왼쪽 아래 모서리. SDK 가 만들고 클래스를 주지 않아 인라인 위치로
 * 찾는다. SDK 가 바뀌어 못 찾으면 축척이 모서리에 머물 뿐 지도에는 영향이 없다.
 */
const scaleCorner = `${canvas} > div[style*="bottom: 0px"][style*="left: 0px"]`;

/** SDK 가 축척에 주는 바깥 여백. 화면에서 띄우는 거리를 이만큼 빼고 계산한다. */
const SCALE_MARGIN_LEFT = "2px";
const SCALE_MARGIN_BOTTOM = "6px";
const scaleShiftY = `calc(${SCALE_MARGIN_BOTTOM} - max(16px, env(safe-area-inset-bottom, 0px)))`;

/*
 * 모서리에 붙으면 잘 보이지 않아 검색창·카드와 같은 16px 안쪽에 둔다. 노치와 홈
 * 표시줄이 그보다 크면 그만큼 비킨다.
 */
globalStyle(scaleCorner, {
  transform: `translate(calc(${vars.layout.safeAreaInlineStart} - ${SCALE_MARGIN_LEFT}), ${scaleShiftY})`,
});

/** 데스크톱에서 화면 아래까지 내려와 왼쪽 아래 모서리를 덮는 카드. */
const COVERING_PANELS =
  "[data-desktop-list-panel], [data-desktop-filter-panel], [data-desktop-detail-panel], [data-search-overlay]";
/** 카드 오른쪽에서 다시 16px 띄운 자리. */
const besidePanel = `${vars.layout.desktopInset} * 2 + ${vars.layout.desktopPanelWidth} - ${SCALE_MARGIN_LEFT}`;

globalStyle(
  `${desktopLayoutFlagSelector}:has(${COVERING_PANELS}) ${scaleCorner}`,
  {
    "@media": {
      [desktopMediaQuery]: {
        transform: `translate(calc(${besidePanel}), ${scaleShiftY})`,
      },
    },
  },
);

// 목록 옆에 상세 카드가 하나 더 붙으면 그 폭만큼 더 비킨다.
globalStyle(
  `${desktopLayoutFlagSelector}:has([data-desktop-detail-panel="beside"]) ${scaleCorner}`,
  {
    "@media": {
      [desktopMediaQuery]: {
        transform: `translate(calc(${besidePanel} + ${vars.layout.desktopPanelGap} + ${vars.layout.desktopPanelWidth}), ${scaleShiftY})`,
      },
    },
  },
);

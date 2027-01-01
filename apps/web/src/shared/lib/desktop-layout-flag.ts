import { DESKTOP_LAYOUT_FLAG_ATTRIBUTE } from "@repo/ui/tokens/layout/layout.css";

/**
 * 데스크톱 레이아웃 기능 플래그.
 *
 * 전 화면이 갖춰져 기본으로 켜져 있다. html 에 플래그 속성이 붙어 있을 때 데스크톱
 * 규칙(CSS 의 desktopLayoutSelector, JS 의 useIsDesktopLayout)이 켜진다.
 *
 * 문제가 생겼을 때 모바일 배치와 견주어 볼 수 있게 끄는 길만 남겨 둔다. 주소에
 * `?desktop=0` 을 붙이면 이 브라우저에 기억되고, `?desktop=1` 로 다시 켠다.
 *
 * 공개 후 안정되면 이 파일과 플래그 셀렉터를 걷어 낸다.
 */
const DESKTOP_LAYOUT_STORAGE_KEY = "zimdugo:desktop-layout";
const DESKTOP_LAYOUT_QUERY_PARAM = "desktop";

/**
 * 인라인 스크립트가 내린 결정을 담아 두는 window 속성 이름.
 *
 * html 의 플래그 속성만으로는 결정이 남지 않는다. 확장 프로그램 등이 첫 페인트 뒤 DOM 을
 * 건드려 하이드레이션이 실패하면, React 가 html 부터 클라이언트에서 다시 그리며 React 가
 * 모르는 속성을 지운다. 결정은 여기에 두고 속성은 거기서 다시 붙인다.
 */
const DESKTOP_LAYOUT_DECISION_KEY = "__zimdugoDesktopLayout";

/**
 * 첫 페인트 전에 html 에 플래그 속성을 붙이는 인라인 스크립트.
 *
 * React 로 속성을 그리지 않는 이유는 하이드레이션이다. 주소 쿼리와 저장소 값은 서버가
 * 알 수 없어, React 가 그리면 서버와 클라이언트 마크업이 갈린다. 기기 판별 스크립트
 * (COMPACT_DEVICE_LAYOUT_SCRIPT) 와 같은 방식으로 React 밖에서 붙인다.
 */
export const DESKTOP_LAYOUT_FLAG_SCRIPT = `
(function () {
  try {
    var enabled = true;
    var key = ${JSON.stringify(DESKTOP_LAYOUT_STORAGE_KEY)};
    var param = new URLSearchParams(window.location.search).get(${JSON.stringify(
      DESKTOP_LAYOUT_QUERY_PARAM,
    )});
    var stored = null;
    // 저장소가 막힌 환경(사생활 보호 모드, 샌드박스 iframe)에서도 주소의 값은 적용한다.
    try {
      if (param === "1" || param === "0") {
        window.localStorage.setItem(key, param);
      }
      stored = window.localStorage.getItem(key);
    } catch (_) {
    }
    var choice = param === "1" || param === "0" ? param : stored;
    if (choice === "1") enabled = true;
    if (choice === "0") enabled = false;
    window[${JSON.stringify(DESKTOP_LAYOUT_DECISION_KEY)}] = enabled;
    if (enabled) {
      document.documentElement.setAttribute(${JSON.stringify(
        DESKTOP_LAYOUT_FLAG_ATTRIBUTE,
      )}, "true");
    }
  } catch (_) {
  }
})();
`;

const readDesktopLayoutDecision = () =>
  (window as unknown as Record<string, unknown>)[DESKTOP_LAYOUT_DECISION_KEY];

/**
 * 데스크톱 레이아웃 플래그가 켜져 있는지. 클라이언트에서만 부른다.
 *
 * 스크립트의 결정을 먼저 본다. 하이드레이션이 실패해 html 속성이 지워진 직후에도 같은
 * 답을 내야 한다. 결정이 없을 때만(스크립트가 돌지 않은 환경) 속성을 본다.
 */
export const isDesktopLayoutFlagOn = () => {
  const decision = readDesktopLayoutDecision();
  if (typeof decision === "boolean") return decision;

  return (
    document.documentElement.getAttribute(DESKTOP_LAYOUT_FLAG_ATTRIBUTE) ===
    "true"
  );
};

/**
 * 플래그가 켜져 있는데 html 속성이 빠져 있으면 다시 붙인다. 클라이언트에서만 부른다.
 *
 * 하이드레이션이 실패하면 React 가 html 을 다시 그리며 이 속성을 지운다. 그러면 CSS 의
 * 데스크톱 규칙이 모두 풀려 넓은 화면에서도 모바일 배치로 보인다.
 */
export const restoreDesktopLayoutFlagAttribute = () => {
  if (!isDesktopLayoutFlagOn()) return;

  const root = document.documentElement;
  if (root.getAttribute(DESKTOP_LAYOUT_FLAG_ATTRIBUTE) !== "true") {
    root.setAttribute(DESKTOP_LAYOUT_FLAG_ATTRIBUTE, "true");
  }
};

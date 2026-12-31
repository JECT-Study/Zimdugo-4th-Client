import type { CSSProperties, ReactNode } from "react";
import { appShellMaxWidth } from "../../../tokens/layout/layout.css.ts";
import { container, documentContainer } from "./AppContainer.css.ts";

export interface AppContainerProps {
  children: ReactNode;
  className?: string;
  mode?: "app" | "document";
}

export const APP_SAFE_AREA_TOP =
  "var(--app-safe-area-top, env(safe-area-inset-top, 0px))";
export const APP_SAFE_AREA_BOTTOM =
  "var(--app-safe-area-bottom, env(safe-area-inset-bottom, 0px))";
export const APP_HEADER_HEIGHT = "var(--app-header-height, 56px)";
export const APP_BOTTOM_NAV_HEIGHT = "var(--app-bottom-nav-height, 60px)";
export const APP_HEADER_OFFSET = `calc(${APP_SAFE_AREA_TOP} + ${APP_HEADER_HEIGHT})`;

const fallbackContainerStyle: CSSProperties & Record<`--${string}`, string> = {
  "--app-safe-area-top": "env(safe-area-inset-top, 0px)",
  "--app-safe-area-bottom": "env(safe-area-inset-bottom, 0px)",
  "--app-header-height": "56px",
  "--app-bottom-nav-height": "60px",
  width: "100%",
  maxWidth: appShellMaxWidth,
  margin: "0 auto",
  boxSizing: "border-box",
  // container 클래스와 같은 값. 이유는 AppContainer.css.ts 참고.
  height: "100%",
  minHeight: "100%",
  // 클래스보다 우선하는 인라인 값이라 다크 테마도 여기서 받아야 한다. 변수는 앱의
  // 첫 페인트 CSS 가 다크일 때만 정한다.
  backgroundColor: "var(--first-paint-surface, #ffffff)",
  position: "relative",
  overflow: "hidden",
  borderLeft: "1px solid var(--first-paint-border, #e6e8eb)",
  borderRight: "1px solid var(--first-paint-border, #e6e8eb)",
  boxShadow: "0 8px 24px rgba(22, 24, 28, 0.08)",
} as const;

const fallbackDocumentContainerStyle: CSSProperties &
  Record<`--${string}`, string> = {
  ...fallbackContainerStyle,
  height: "auto",
  minHeight: "100dvh",
  overflow: "visible",
};

export function AppContainer({
  children,
  className,
  mode = "app",
}: AppContainerProps) {
  const isDocumentMode = mode === "document";

  return (
    <div
      className={[container, isDocumentMode ? documentContainer : "", className]
        .filter(Boolean)
        .join(" ")}
      style={
        isDocumentMode ? fallbackDocumentContainerStyle : fallbackContainerStyle
      }
    >
      {children}
    </div>
  );
}

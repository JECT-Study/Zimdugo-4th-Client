import type { CSSProperties } from "react";
import {
  loadingContent,
  loadingLabel,
  loadingSpinner,
  mapArea,
  skeletonContainer,
} from "./MapSkeleton.css";

const containerFallbackStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "var(--first-paint-map, #eef0f3)",
  pointerEvents: "auto",
  touchAction: "none",
};

const mapAreaFallbackStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  zIndex: 1,
  background: "var(--first-paint-map, #eef0f3)",
};

interface MapLoadingOverlayProps {
  label: string;
  message: string;
  /** 안내를 지도에서 실제로 보이는 영역의 가운데로 옮길 때 쓴다. */
  className?: string;
}

export function MapLoadingOverlay({
  label,
  message,
  className,
}: MapLoadingOverlayProps) {
  return (
    <output
      className={[skeletonContainer, className].filter(Boolean).join(" ")}
      style={containerFallbackStyle}
      aria-live="polite"
      aria-label={label}
    >
      <div
        className={mapArea}
        style={mapAreaFallbackStyle}
        aria-hidden="true"
      />
      <div className={loadingContent}>
        <div className={loadingSpinner} aria-hidden="true" />
        <p className={loadingLabel}>{message}</p>
      </div>
    </output>
  );
}

import { BrandSymbolIcon, BrandTextLogoLarge } from "@repo/ui/assets/icons";
import type { CSSProperties } from "react";

const symbolFrameStyle = {
  width: "90px",
  height: "90px",
  transform: "rotate(-18.64deg)",
  aspectRatio: "1 / 1",
} satisfies CSSProperties;

const symbolSlotStyle = {
  width: "114px",
  height: "114px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
} satisfies CSSProperties;

const wordmarkStyle = {
  display: "block",
  width: "158px",
  height: "28px",
} satisfies CSSProperties;

/** 로그인 화면의 심볼 + 글자 로고. 모바일 페이지와 데스크톱 모달이 같이 쓴다. */
export function LoginBrandLogo() {
  return (
    <>
      <div style={symbolSlotStyle}>
        <div style={symbolFrameStyle}>
          <BrandSymbolIcon width={90} height={90} />
        </div>
      </div>
      <div style={wordmarkStyle}>
        <BrandTextLogoLarge />
      </div>
    </>
  );
}

import { style } from "@vanilla-extract/css";
import { field, fieldState, inputText } from "../input/Input.css.ts";

/** 검색 입력창과 같은 표면. 테두리·여백·높이는 Input 이 정하고 버튼 기본값만 걷는다. */
export const trigger = style([
  field,
  fieldState.searchHome,
  {
    margin: 0,
    appearance: "none",
    fontFamily: "inherit",
    cursor: "pointer",
    WebkitTapHighlightColor: "transparent",
  },
]);

/** 입력창의 글자와 같은 자리에 오도록 브라우저가 input 에 주는 안쪽 여백을 맞춘다. */
export const triggerText = style([
  inputText,
  {
    padding: "1px 2px",
  },
]);

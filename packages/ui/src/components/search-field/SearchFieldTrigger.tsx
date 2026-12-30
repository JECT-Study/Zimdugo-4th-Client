import type { MouseEventHandler } from "react";
import { IconNormalSearch24 } from "../../assets/icons/Icons.tsx";
import {
  iconSlot,
  inputTextTone,
  labelType,
  labelTypeWithLeftSearch,
} from "../input/Input.css.ts";
import { trigger, triggerText } from "./SearchFieldTrigger.css.ts";

export interface SearchFieldTriggerProps {
  /** 스크린 리더가 읽는 이름. 값이 있으면 뒤에 붙여 함께 읽는다. */
  label: string;
  placeholder: string;
  value?: string;
  className?: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
}

/**
 * 검색 입력창처럼 보이지만 누르면 검색 화면을 여는 버튼.
 *
 * 글자를 받지 않는 자리에 읽기 전용 `SearchField` 를 두면 포커스만 옮겨도 열리거나,
 * 이미 포커스가 있을 때 눌러도 열리지 않는다. 겉모습은 `Input` 의 스타일을 함께 쓴다.
 */
export function SearchFieldTrigger({
  label,
  placeholder,
  value = "",
  className,
  onClick,
}: SearchFieldTriggerProps) {
  const hasValue = value.trim().length > 0;

  return (
    <button
      type="button"
      className={[trigger, className].filter(Boolean).join(" ")}
      aria-label={hasValue ? `${label}, ${value}` : label}
      onClick={onClick}
    >
      <span className={[labelType, labelTypeWithLeftSearch].join(" ")}>
        <span className={iconSlot}>
          <IconNormalSearch24 size={24} />
        </span>
        <span
          className={[
            triggerText,
            hasValue ? inputTextTone.on : inputTextTone.off,
          ].join(" ")}
        >
          {hasValue ? value : placeholder}
        </span>
      </span>
    </button>
  );
}

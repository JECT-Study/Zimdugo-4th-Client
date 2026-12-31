import { useEffect, useRef } from "react";

/** 자기 Esc 처리를 따로 가진 것들. 떠 있는 동안에는 그쪽이 Esc 를 받는다. */
const OWN_ESCAPE_SELECTOR = '[role="dialog"], [role="listbox"]';

/**
 * 모달·드롭다운이 없을 때 누른 Esc 를 듣는다.
 *
 * 캡처 단계에서 듣는다. 모달이 먼저 Esc 를 처리해 사라진 뒤에 확인하면 모달이 없는
 * 것으로 보여, 한 번 누른 Esc 가 모달과 그 아래 화면을 함께 닫는다.
 *
 * 누르고 있는 동안 반복되는 입력과 글자 조합을 취소하는 Esc 는 흘려보낸다.
 */
export const useEscapeKey = (onEscape: () => void, isEnabled: boolean) => {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.isComposing) return;
      if (document.querySelector(OWN_ESCAPE_SELECTOR)) return;

      onEscapeRef.current();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isEnabled]);
};

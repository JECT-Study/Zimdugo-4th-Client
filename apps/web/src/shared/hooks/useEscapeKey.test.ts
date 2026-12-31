// @vitest-environment jsdom

import { cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEscapeKey } from "./useEscapeKey";

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("useEscapeKey", () => {
  it("Esc 를 누르면 알린다", () => {
    const handleEscape = vi.fn();
    renderHook(() => useEscapeKey(handleEscape, true));

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(handleEscape).toHaveBeenCalledTimes(1);
  });

  it("같은 Esc 로 모달이 먼저 사라져도 아래 화면은 닫지 않는다", () => {
    const handleEscape = vi.fn();
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.addEventListener("keydown", () => dialog.remove());
    document.body.append(dialog);
    renderHook(() => useEscapeKey(handleEscape, true));

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(dialog.isConnected).toBe(false);
    expect(handleEscape).not.toHaveBeenCalled();
  });

  it("누르고 있는 동안의 반복 입력과 글자 조합 중의 Esc 는 흘려보낸다", () => {
    const handleEscape = vi.fn();
    renderHook(() => useEscapeKey(handleEscape, true));

    fireEvent.keyDown(document.body, { key: "Escape", repeat: true });
    fireEvent.keyDown(document.body, { key: "Escape", isComposing: true });

    expect(handleEscape).not.toHaveBeenCalled();
  });

  it("꺼져 있으면 듣지 않는다", () => {
    const handleEscape = vi.fn();
    renderHook(() => useEscapeKey(handleEscape, false));

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(handleEscape).not.toHaveBeenCalled();
  });
});

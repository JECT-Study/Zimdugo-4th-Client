// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { moveSearchOptionFocus } from "./move-search-option-focus";

const setup = () => {
  document.body.innerHTML = `
    <div id="root">
      <button id="back"></button>
      <input id="input" />
      <button id="first" data-search-option></button>
      <button id="remove"></button>
      <button id="second" data-search-option></button>
    </div>`;
  return document.getElementById("root") as HTMLElement;
};

const focus = (id: string) => document.getElementById(id)?.focus();
const focusedId = () => document.activeElement?.id;

describe("moveSearchOptionFocus", () => {
  let root: HTMLElement;

  beforeEach(() => {
    root = setup();
  });

  it("입력창에서 내려가며 삭제 버튼을 건너뛰고 항목만 오간다", () => {
    focus("input");

    moveSearchOptionFocus(root, "ArrowDown");
    expect(focusedId()).toBe("first");
    moveSearchOptionFocus(root, "ArrowDown");
    expect(focusedId()).toBe("second");
  });

  it("첫 항목에서 올라가면 입력창으로 돌아간다", () => {
    focus("first");

    expect(moveSearchOptionFocus(root, "ArrowUp")).toBe(true);
    expect(focusedId()).toBe("input");
  });

  it("양 끝에서는 멈춘다", () => {
    focus("second");
    expect(moveSearchOptionFocus(root, "ArrowDown")).toBe(false);
    expect(focusedId()).toBe("second");

    focus("input");
    expect(moveSearchOptionFocus(root, "ArrowUp")).toBe(false);
    expect(focusedId()).toBe("input");
  });

  it("포커스가 어디에도 없으면 아래 방향키로 첫 항목에 들어간다", () => {
    expect(moveSearchOptionFocus(root, "ArrowUp")).toBe(false);
    expect(moveSearchOptionFocus(root, "ArrowDown")).toBe(true);
    expect(focusedId()).toBe("first");
  });

  it("목록 밖의 검색창을 시작 자리로 넘기면 첫 항목과 오간다", () => {
    const trigger = document.createElement("button");
    trigger.id = "trigger";
    document.body.append(trigger);
    trigger.focus();

    moveSearchOptionFocus(root, "ArrowDown", trigger);
    expect(focusedId()).toBe("first");
    moveSearchOptionFocus(root, "ArrowUp", trigger);
    expect(focusedId()).toBe("trigger");
  });

  it("항목이 아닌 버튼에서는 포커스를 옮기지 않는다", () => {
    focus("back");

    expect(moveSearchOptionFocus(root, "ArrowDown")).toBe(false);
    expect(focusedId()).toBe("back");
  });
});

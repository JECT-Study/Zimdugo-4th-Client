// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { FormProvider, useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ReportLocationSection } from "./ReportLocationSection";

const ADDRESS = "서울 강남구 강남대로 396";

function Harness({ isMapVisible }: { isMapVisible: boolean }) {
  const form = useForm();
  const [address, setAddress] = useState(ADDRESS);

  return (
    <FormProvider {...form}>
      <ReportLocationSection
        address={address}
        selectedCoords={address ? { lat: 37.4979, lng: 127.0276 } : null}
        onOpenOverlay={() => {}}
        onResetLocation={() => setAddress("")}
        isMapVisible={isMapVisible}
      />
    </FormProvider>
  );
}

describe("ReportLocationSection", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const resetLocation = (isMapVisible: boolean) => {
    act(() => root.render(<Harness isMapVisible={isMapVisible} />));
    const resetButton = container.querySelectorAll("button")[1];
    act(() => {
      resetButton?.focus();
      resetButton?.click();
    });
  };

  it("지도가 옆에 있으면 초기화 뒤 버튼을 없애고 주소 칸에 포커스를 둔다", () => {
    resetLocation(true);

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(container.textContent).not.toContain(ADDRESS);
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("지도가 옆에 없으면 초기화 뒤에도 버튼과 포커스가 그대로 남는다", () => {
    resetLocation(false);

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(2);
    expect(document.activeElement).toBe(buttons[1]);
  });
});

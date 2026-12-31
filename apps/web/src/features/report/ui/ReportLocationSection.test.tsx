// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { FormProvider, useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReportLocationSection } from "./ReportLocationSection";

const ADDRESS = "서울 강남구 강남대로 396";

interface HarnessProps {
  isMapVisible: boolean;
  onOpenOverlay?: () => void;
  onReturnToLocation?: () => void;
}

function Harness({
  isMapVisible,
  onOpenOverlay = () => {},
  onReturnToLocation,
}: HarnessProps) {
  const form = useForm();
  const [address, setAddress] = useState(ADDRESS);

  return (
    <FormProvider {...form}>
      <ReportLocationSection
        address={address}
        selectedCoords={address ? { lat: 37.4979, lng: 127.0276 } : null}
        onOpenOverlay={onOpenOverlay}
        onResetLocation={() => setAddress("")}
        isMapVisible={isMapVisible}
        onReturnToLocation={onReturnToLocation}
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

  const renderSection = (isMapVisible: boolean, onOpenOverlay?: () => void) => {
    act(() =>
      root.render(
        <Harness isMapVisible={isMapVisible} onOpenOverlay={onOpenOverlay} />,
      ),
    );
    return container.querySelectorAll("button");
  };

  it.each([true, false])(
    "정한 위치도 주소 칸을 눌러 다시 고를 수 있다 (지도가 옆에 있음: %s)",
    (isMapVisible) => {
      const onOpenOverlay = vi.fn();
      const [addressButton] = renderSection(isMapVisible, onOpenOverlay);

      act(() => addressButton?.click());

      expect(onOpenOverlay).toHaveBeenCalledTimes(1);
      expect(container.textContent).toContain(ADDRESS);
    },
  );

  it("지도가 옆에 있으면 초기화 버튼을 폼에 두지 않는다", () => {
    expect(renderSection(true)).toHaveLength(1);
  });

  it("다시 고르는 동안에는 정한 위치로 돌아갈 수 있고 포커스는 주소 칸에 남는다", () => {
    const onReturnToLocation = vi.fn();
    act(() =>
      root.render(
        <Harness isMapVisible onReturnToLocation={onReturnToLocation} />,
      ),
    );
    const [addressButton, returnButton] = container.querySelectorAll("button");

    act(() => returnButton?.click());

    expect(onReturnToLocation).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain(ADDRESS);
    expect(document.activeElement).toBe(addressButton);
  });

  it("지도가 옆에 없으면 초기화 뒤에도 버튼과 포커스가 그대로 남는다", () => {
    const resetButton = renderSection(false)[1];
    act(() => {
      resetButton?.focus();
      resetButton?.click();
    });

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(2);
    expect(container.textContent).not.toContain(ADDRESS);
    expect(document.activeElement).toBe(buttons[1]);
  });
});

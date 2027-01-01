import { describe, expect, it } from "vitest";
import { validateMapScreenSearch } from "#/features/search/model/map-screen-search";
import {
  DESKTOP_SETTINGS_SECTION,
  type DesktopSettingsSection,
  readDesktopSettingsSectionParam,
  resolveDesktopSettingsTarget,
  resolveMobileSettingsPath,
} from "./desktop-settings-section";

describe("resolveDesktopSettingsTarget", () => {
  it("모바일 설정 화면 주소를 같은 모달 하위 페이지로 옮긴다", () => {
    expect(resolveDesktopSettingsTarget("/settings")).toEqual({
      section: "profile",
    });
    expect(resolveDesktopSettingsTarget("/settings/terms/")).toEqual({
      section: "terms",
    });
    expect(resolveDesktopSettingsTarget("/my/favorites")).toEqual({
      section: "favorites",
    });
  });

  it("공지 상세 주소는 번호를 함께 옮기고, 잘못된 번호면 목록으로 연다", () => {
    expect(resolveDesktopSettingsTarget("/notices/12")).toEqual({
      section: "notices",
      notice: 12,
    });
    expect(resolveDesktopSettingsTarget("/notices/abc")).toEqual({
      section: "notices",
    });
  });

  it("설정과 무관한 주소는 옮기지 않는다", () => {
    expect(resolveDesktopSettingsTarget("/")).toBeNull();
    expect(resolveDesktopSettingsTarget("/report")).toBeNull();
  });
});

describe("resolveMobileSettingsPath", () => {
  it("모든 하위 페이지가 모바일 주소를 거쳐 같은 하위 페이지로 돌아온다", () => {
    for (const section of Object.values(
      DESKTOP_SETTINGS_SECTION,
    ) as DesktopSettingsSection[]) {
      expect(
        resolveDesktopSettingsTarget(resolveMobileSettingsPath(section)),
      ).toEqual({ section });
    }
    expect(
      resolveDesktopSettingsTarget(resolveMobileSettingsPath("notices", 7)),
    ).toEqual({ section: "notices", notice: 7 });
  });
});

describe("지도 주소의 설정 파라미터", () => {
  it("모르는 하위 페이지 값은 버린다", () => {
    expect(readDesktopSettingsSectionParam("billing")).toBeUndefined();
    expect(
      validateMapScreenSearch({ settings: "billing" }).settings,
    ).toBeUndefined();
  });

  it("공지 번호는 공지사항을 볼 때만 남긴다", () => {
    expect(
      validateMapScreenSearch({ settings: "notices", notice: "3" }),
    ).toMatchObject({ settings: "notices", notice: 3 });
    expect(
      validateMapScreenSearch({ settings: "terms", notice: "3" }).notice,
    ).toBeUndefined();
  });

  it("제보 번호는 제보 히스토리를 볼 때만 남기고 잘못된 번호는 버린다", () => {
    expect(
      validateMapScreenSearch({ settings: "reports", report: "7" }),
    ).toMatchObject({ settings: "reports", report: 7 });
    expect(
      validateMapScreenSearch({ settings: "notices", report: "7" }).report,
    ).toBeUndefined();
    expect(
      validateMapScreenSearch({ settings: "reports", report: "-1" }).report,
    ).toBeUndefined();
  });
});

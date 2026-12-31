import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 테마를 따르지 않는 고정 색이 새로 들어오는 것을 막는다.
 *
 * 고정 색은 다크에서 흰 배경이나 안 보이는 글자로 남는데, 라이트로만 개발하면 눈에
 * 띄지 않는다. 시맨틱 토큰(`vars.color.bg.default` 등)을 쓰면 두 테마가 함께 맞는다.
 *
 * 브랜드 색 위의 흰 글자나 사진 위의 어두운 막처럼 고정이 맞는 자리도 있다. 그런 줄 수를
 * 파일마다 적어 두고, 늘거나 줄면 실패시켜 의도한 변경인지 확인하게 한다.
 */
const REPO_ROOT = join(process.cwd(), "../..");
const SOURCE_ROOTS = ["apps/web/src", "packages/ui/src"];
/** 국기와 소셜 로고는 테마와 무관하게 정해진 색이라 뺀다. */
const SKIPPED_PATH =
  /\/(paraglide|storybook|tokens)\/|\/(IconFlagCircle24|LanguageFlagIcon|IconSocialProvider18)\.|\.(test|stories)\.tsx?$|\/Overview\.css\.ts$/;

const FIXED_COLOR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])|\brgba?\(|["'](?:white|black)["']|palette\.gray\b/i;

const ALLOWED_LINE_COUNTS: Record<string, number> = {
  "apps/web/src/composites/locker-detail/LockerDetailBottomSheet.css.ts": 6,
  "apps/web/src/composites/locker-detail/LockerDetailMoreActionsModal.css.ts": 1,
  "apps/web/src/composites/locker-detail/LockerPinCard.css.ts": 1,
  "apps/web/src/composites/search/NavigationPlatformPopup.css.ts": 2,
  "apps/web/src/entities/locker/ui/detail-info-graphic/LockerDetailInfoGraphic.css.ts": 1,
  "apps/web/src/entities/locker/ui/realtime-availability/LockerRealtimeStatusCard.css.ts": 6,
  "apps/web/src/entities/map/model/map-marker.ts": 4,
  "apps/web/src/entities/map/model/naver-map-style.ts": 2,
  "apps/web/src/entities/map/model/useLockerMarkers.ts": 1,
  "apps/web/src/entities/map/ui/MapError.tsx": 1,
  "apps/web/src/entities/map/ui/MyLocationMarker.tsx": 1,
  "apps/web/src/entities/map/ui/map-skeleton/MapControlsSkeleton.tsx": 1,
  "apps/web/src/entities/map/ui/map-skeleton/MapSkeleton.css.ts": 2,
  "apps/web/src/entities/report/ui/ReportDetailViewerModal.css.ts": 1,
  "apps/web/src/entities/search/ui/SearchMarkerIcon.tsx": 1,
  "apps/web/src/entities/user/ui/profile-image/ProfileImage.css.ts": 1,
  "apps/web/src/features/auth/sign-in/ui/social-login-stack/SocialLoginStack.css.ts": 6,
  "apps/web/src/features/locker-correction/ui/LockerCorrectionRequestFlow.tsx": 2,
  "apps/web/src/features/locker-correction/ui/LockerCorrectionRequestModal.css.ts": 2,
  "apps/web/src/features/locker-timer/ui/LockerTimerModal.css.ts": 15,
  "apps/web/src/features/locker-timer/ui/LockerTimerModal.tsx": 3,
  "apps/web/src/features/report/ui/LocationPickerOverlay.css.ts": 3,
  "apps/web/src/features/report/ui/report-page-fallback.ts": 1,
  "apps/web/src/features/report/ui/report.css.ts": 6,
  "apps/web/src/features/settings/legal/ui/legal-document.css.ts": 1,
  "apps/web/src/features/settings/service-guide/ui/service-guide.css.ts": 1,
  "apps/web/src/routes/-index.css.ts": 3,
  "apps/web/src/routes/__root.tsx": 1,
  "apps/web/src/routes/report.tsx": 2,
  "apps/web/src/shared/lib/app-color-scheme.ts": 1,
  "apps/web/src/shared/ui/OriginalImagePreview.css.ts": 9,
  "apps/web/src/shared/ui/PageTransitionOverlay.css.ts": 3,
  "apps/web/src/shared/ui/StatusScreen.css.ts": 1,
  "apps/web/src/shared/ui/desktop-modal.css.ts": 1,
  "packages/ui/src/assets/icons/Icons.tsx": 6,
  "packages/ui/src/components/checkbox/Checkbox.tsx": 1,
  "packages/ui/src/components/cluster-map-pin/ClusterMapPin.tsx": 2,
  "packages/ui/src/components/control-chip/ControlChip.css.ts": 2,
  "packages/ui/src/components/dropdown/Dropdown.css.ts": 1,
  "packages/ui/src/components/feedback/skeleton/skeleton-theme.ts": 2,
  "packages/ui/src/components/layout/app-container/AppContainer.tsx": 1,
  "packages/ui/src/components/map-pin-marker/MapPinMarker.tsx": 6,
  "packages/ui/src/components/popover/Popover.css.ts": 1,
  "packages/ui/src/components/popup-picker/PopupPicker.css.ts": 2,
  "packages/ui/src/components/popup/Popup.css.ts": 1,
  "packages/ui/src/components/radio/Radio.css.ts": 6,
  "packages/ui/src/components/snackbar/Snackbar.css.ts": 2,
  "packages/ui/src/components/toggle/Toggle.css.ts": 3,
};

const listSourceFiles = (directory: string): string[] =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !SKIPPED_PATH.test(path));

const removeNonColors = (source: string) =>
  source
    // 주석의 이슈 번호(#219)와 색 설명은 세지 않는다. 주소의 // 는 건드리지 않는다.
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ""))
    .replace(/(^|\s)\/\/.*$/gm, "$1")
    // 첫 페인트 변수의 라이트 대체값은 다크에서 변수 값으로 바뀐다.
    .replace(/var\(--first-paint-[a-z-]+,(?:[^()]|\([^()]*\))*\)/g, "");

const countFixedColorLines = (source: string) =>
  removeNonColors(source)
    .split("\n")
    .filter((line) => FIXED_COLOR.test(line)).length;

describe("고정 색 금지", () => {
  it.each([
    ['color: "#4B5563",', 1],
    ['backgroundColor: "white",', 1],
    ["color: vars.color.palette.gray[600],", 1],
    ['boxShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",', 1],
    ["color: vars.color.text.title,", 0],
    ['background: "var(--first-paint-surface, rgba(255, 255, 255, 0.78))",', 0],
    ["// #219 에서 정한 규칙", 0],
  ])("%s 는 고정 색 줄 %i 개로 센다", (source, expected) => {
    expect(countFixedColorLines(source)).toBe(expected);
  });

  it("고정 색을 쓰는 줄은 파일별로 허용한 수와 같다", () => {
    const counts: Record<string, number> = {};
    for (const root of SOURCE_ROOTS) {
      for (const path of listSourceFiles(join(REPO_ROOT, root))) {
        const count = countFixedColorLines(readFileSync(path, "utf8"));
        if (count > 0) counts[relative(REPO_ROOT, path)] = count;
      }
    }

    expect(
      counts,
      "고정 색 대신 vars.color 의 시맨틱 토큰을 쓴다. 두 테마에서 같은 색이 맞는 자리거나 다크 색을 따로 지정했다면 ALLOWED_LINE_COUNTS 를 고친다.",
    ).toEqual(ALLOWED_LINE_COUNTS);
  });
});

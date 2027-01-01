import { expect, type Page, test } from "@playwright/test";

/**
 * 제보 히스토리에서 고른 제보가 어디에 펼쳐지는지 본다.
 *
 * 데스크톱은 설정 모달의 같은 칸, 모바일은 목록 위 바텀시트다. 본문은 둘이 같아서
 * 본문 글자만 보면 어느 쪽인지 가를 수 없다. 담긴 창까지 함께 확인한다.
 */

const REPORT_COUNT = 12;
const LAST_REPORT_ID = REPORT_COUNT;
const PHOTO_URL = "https://photo.test/report.png";
const PHOTO_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

const reportName = (reportId: number) => `제보 ${reportId}번 보관함`;

const reportItems = Array.from({ length: REPORT_COUNT }, (_, index) => ({
  reportId: index + 1,
  lockerName: reportName(index + 1),
  roadAddress: "서울 마포구 양화로 160",
  lockerType: "SUBWAY_STATION",
  reportStatus: "SUBMITTED",
  updatedAt: "2026-08-01T00:00:00",
  imageUrl: null,
}));

const createReportDetail = (reportId: number) => ({
  reportId,
  lockerName: reportName(reportId),
  roadAddress: "서울 마포구 양화로 160",
  latitude: 37.5572,
  longitude: 126.9245,
  hasFloor: true,
  floorType: "UNDERGROUND",
  floorNumber: 2,
  indoorOutdoorType: "INDOOR",
  lockerType: "SUBWAY_STATION",
  sizeTypes: ["SMALL", "MEDIUM"],
  priceType: "PAID",
  minPrice: 2000,
  maxPrice: 5000,
  operatingTimeType: "TIME_RANGE",
  startTime: "06:00",
  endTime: "23:30",
  // 목록에는 없고 상세에만 있는 글자. 상세가 떴는지를 이것으로 가른다.
  additionalInfo: `상세 전용 안내 ${reportId}`,
  imageUrl: PHOTO_URL,
  locationConsentAgreed: true,
  reportStatus: "SUBMITTED",
});

const settingsModal = (page: Page) =>
  page.getByRole("dialog", { name: "설정", exact: true });
const mobileSheet = (page: Page) =>
  page.getByRole("dialog", { name: "제보 상세 보기" });
const detailOnlyText = (reportId: number) => `상세 전용 안내 ${reportId}`;

test.use({
  locale: "ko-KR",
  geolocation: { latitude: 37.5572, longitude: 126.9245 },
  permissions: ["geolocation"],
});

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([
    {
      name: "auth-storage",
      value: encodeURIComponent(
        '{"state":{"isAuthenticated":true},"version":0}',
      ),
      url: baseURL,
    },
  ]);
  await page.route("**/oapi.map.naver.com/**", (route) => route.abort());
  await page.route(PHOTO_URL, (route) =>
    route.fulfill({ contentType: "image/png", body: PHOTO_PIXEL }),
  );
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    (route) => {
      const { pathname } = new URL(route.request().url());
      const detailMatch = pathname.match(/\/me\/locker-reports\/(\d+)$/);
      const data = pathname.endsWith("/auth/refresh")
        ? {
            accessToken: "stub",
            userId: 1,
            email: "stub@example.com",
            provider: "google",
          }
        : detailMatch
          ? createReportDetail(Number(detailMatch[1]))
          : pathname.includes("/me/locker-reports")
            ? { items: reportItems, totalCount: REPORT_COUNT, hasNext: false }
            : { items: [] };

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          message: "ok",
          status: 200,
          data,
        }),
      });
    },
  );
});

test.describe("데스크톱", () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
  });

  test("제보를 고르면 설정 모달 안에서 상세를 펼치고 ← 로 보던 줄에 돌아온다", async ({
    page,
  }) => {
    await page.goto("/?settings=reports&desktop=1");
    const modal = settingsModal(page);
    const lastReport = modal.getByText(reportName(LAST_REPORT_ID), {
      exact: true,
    });
    await expect(lastReport).not.toBeInViewport();

    await lastReport.scrollIntoViewIfNeeded();
    await lastReport.click();
    await expect(modal.getByText(detailOnlyText(LAST_REPORT_ID))).toBeAttached();
    await expect(page).toHaveURL(/settings=reports&report=12/);
    // 목록에서 내린 만큼 상세까지 내려간 채 열리면 제목이 보이지 않는다.
    await expect(
      modal.getByRole("heading", { name: reportName(LAST_REPORT_ID) }),
    ).toBeInViewport();
    await expect(mobileSheet(page)).toHaveCount(0);

    await modal.getByRole("button", { name: "뒤로" }).click();
    await expect(page).not.toHaveURL(/report=/);
    await expect(lastReport).toBeInViewport();
  });

  test("상세를 오래 보다가 ← 로 돌아와도 보던 줄을 보여 준다", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/?settings=reports&desktop=1");
    const modal = settingsModal(page);
    const lastReport = modal.getByText(reportName(LAST_REPORT_ID), {
      exact: true,
    });
    await lastReport.scrollIntoViewIfNeeded();
    await lastReport.click();
    await expect(modal.getByText(detailOnlyText(LAST_REPORT_ID))).toBeAttached();

    // 캐시 기본 보관 시간(5분)을 넘긴다.
    await page.clock.fastForward("06:00");
    await modal.getByRole("button", { name: "뒤로" }).click();
    await expect(lastReport).toBeInViewport();
  });

  test("상세 주소로 바로 들어와도 같은 제보를 설정 모달에 띄운다", async ({
    page,
  }) => {
    await page.goto("/?settings=reports&report=3&desktop=1");
    await expect(
      settingsModal(page).getByText(detailOnlyText(3)),
    ).toBeAttached();
  });

  test("사진 원본에서 Esc 를 누르면 원본만 닫히고 상세는 남는다", async ({
    page,
  }) => {
    await page.goto("/?settings=reports&report=3&desktop=1");
    const modal = settingsModal(page);
    await modal.getByRole("button", { name: "사진" }).click();
    const preview = page.getByRole("dialog", { name: "사진" });
    await expect(preview).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await expect(modal.getByText(detailOnlyText(3))).toBeAttached();
  });
});

test("모바일은 제보 상세를 목록 위 바텀시트로 띄운다", async ({ page }) => {
  await page.goto("/my/reports");
  await page.getByText(reportName(1), { exact: true }).click();
  await expect(mobileSheet(page).getByText(detailOnlyText(1))).toBeAttached();
  // 본문이 붙어 있어도 시트가 화면 아래에 남았을 수 있다. 시트 제목이 보이는지 본다.
  await expect(
    mobileSheet(page).getByRole("heading", { name: reportName(1) }),
  ).toBeInViewport();
  await expect(page).toHaveURL(/\/my\/reports$/);
});

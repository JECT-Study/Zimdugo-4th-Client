import { expect, type Page, test } from "@playwright/test";

/**
 * 없는 페이지와 화면 오류 안내, 그리고 거른 주소 값이 화면까지 새지 않는지 본다.
 *
 * 라우터는 검증 전 주소 값 위에 검증 결과를 덮어쓴다. 검증 함수만 부르는 단위 테스트로는
 * 거른 값이 되살아나는 것을 볼 수 없어 주소로 들어가 확인한다.
 */

const DESKTOP_VIEWPORT = { width: 1440, height: 900 } as const;
const DEFAULT_ERROR_TEXT = "Something went wrong!";

const settingsModal = (page: Page) =>
  page.getByRole("dialog", { name: "설정", exact: true });

const isFillingViewport = (page: Page) =>
  page.evaluate(() => {
    const at = (x: number) =>
      document
        .elementFromPoint(x, window.innerHeight / 2)
        ?.contains(document.querySelector("h1"));
    return Boolean(at(4) && at(window.innerWidth - 4));
  });

test.use({ locale: "ko-KR" });

test.beforeEach(async ({ page }) => {
  await page.route("**/oapi.map.naver.com/**", (route) => route.abort());
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        code: "SUCCESS",
        message: "ok",
        status: 200,
        // 약관 문서는 배열을, 나머지는 목록 객체를 받는다.
        data: /documents/.test(route.request().url())
          ? []
          : { items: [] },
      }),
    }),
  );
});

test("없는 주소는 404 로 답하고 홈으로 가는 길을 준다", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "페이지를 찾을 수 없습니다" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "홈으로", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("[data-map-state]")).toBeAttached();
});

test("영어 주소에서는 404 안내도 영어로 보이고 영어 홈으로 간다", async ({
  page,
}) => {
  await page.goto("/en/no-such-page");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Go to home" }).click();
  await expect(page).toHaveURL(/\/en\/?$/);
});

test.describe("데스크톱", () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test("데스크톱 404 안내는 모바일 열이 아니라 화면 전체를 채운다", async ({
    page,
  }) => {
    await page.goto("/no-such-page?desktop=1");
    await expect(page.getByRole("heading")).toBeVisible();
    expect(await isFillingViewport(page)).toBe(true);
  });

  test("없는 설정 이름으로 들어오면 설정 없이 지도 화면을 보여 준다", async ({
    page,
  }) => {
    await page.goto("/?settings=account&desktop=1");
    await expect(page.locator('[data-map-state="error"]')).toBeAttached();
    await expect(page.getByText(DEFAULT_ERROR_TEXT)).toHaveCount(0);
    await expect(settingsModal(page)).toHaveCount(0);
  });

  test("맞는 설정 이름으로 들어오면 설정 모달을 띄운다", async ({ page }) => {
    await page.goto("/?settings=language&desktop=1");
    await expect(settingsModal(page)).toBeVisible();
  });
});

test("모바일에서 없는 설정 이름으로 들어와도 지도 화면에 머문다", async ({
  page,
}) => {
  await page.goto("/?settings=account");
  await expect(page.locator('[data-map-state="error"]')).toBeAttached();
  await expect(page).not.toHaveURL(/\/settings/);
});

test("약관 주소의 returnTo 가 외부 주소면 무시하고 뒤로 버튼은 설정으로 간다", async ({
  page,
  baseURL,
}) => {
  const externalRequests: string[] = [];
  await page.route("https://evil.example/**", (route) => {
    externalRequests.push(route.request().url());
    return route.abort();
  });

  await page.goto(
    `/settings/privacy?returnTo=${encodeURIComponent("https://evil.example/")}`,
  );
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /뒤로/ }).click();

  await expect(page).toHaveURL(`${baseURL}/settings`);
  expect(externalRequests).toEqual([]);
});

test("화면 스크립트를 못 받으면 앱의 오류 안내를 보이고 다시 시도로 되살린다", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.waitForLoadState("networkidle");
  const pattern = /\/assets\/.*language.*\.js/i;
  await page.route(pattern, (route) => route.abort());

  await page.goto("/settings/language");
  const alert = page.getByRole("alert");
  await expect(alert.getByRole("heading")).toHaveText(
    "화면을 불러오지 못했습니다",
  );

  await page.unroute(pattern);
  await alert.getByRole("button", { name: "다시 시도" }).click();
  await expect(alert).toHaveCount(0);
  await expect(page.getByText("English")).toBeVisible();
});

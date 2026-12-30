import { expect, type Page, test } from "@playwright/test";

/**
 * 지도 SDK 를 불러오지 못하면 오류 안내만 남기고 검색·목록·상세를 내리는지, 다시
 * 시도해 지도가 뜨면 보던 화면이 돌아오는지 본다.
 *
 * "다시 시도" 는 이 화면에서 빠져나가는 유일한 길이라, 보이는지가 아니라 실제로
 * 눌리는지를 잰다. 시트가 덮고 있으면 trial 클릭이 실패한다.
 */

const KEYWORD = "강남역";
const LOCKER_ID = 500;
const LIST_LOCKER_NAME = "결과 목록 강남역 보관함";
/** 목록과 출처가 갈리도록 이름을 다르게 둔다. */
const DETAIL_LOCKER_NAME = "상세 강남역 4번 출구 보관함";
const MAP_SDK_URL = "**/oapi.map.naver.com/**";
const DESKTOP_VIEWPORT = { width: 1440, height: 900 } as const;

const lockerRaw = {
  lockerId: LOCKER_ID,
  lockerName: DETAIL_LOCKER_NAME,
  roadAddress: "서울 강남구 강남대로 지하 396",
  latitude: 37.4979,
  longitude: 127.0276,
  lockerType: "SUBWAY",
  updatedAt: "2026-08-01T00:00:00",
  distanceMeters: 120,
  minPrice: 2000,
  maxPrice: 4000,
  isFavorite: false,
  floor: 1,
  groundLevelType: "UNDERGROUND",
  lockerSizes: ["SMALL"],
  detailInfo: "개찰구를 지나 왼쪽",
  accurateVoteCount: 1,
  inaccurateVoteCount: 0,
};

const searchItemRaw = {
  ...lockerRaw,
  type: "LOCKER",
  lockerName: LIST_LOCKER_NAME,
  placeId: 900,
  placeName: "강남역",
  lockers: [],
};

const stubFailedMap = async (page: Page) => {
  await page.route(MAP_SDK_URL, (route) => route.abort());
  await page.route("**/api/v1/**", async (route) => {
    const url = route.request().url();
    const data = url.includes("/lockers/search")
      ? {
          count: 1,
          bounds: { swLat: 37.49, swLng: 127.01, neLat: 37.51, neLng: 127.04 },
          items: [searchItemRaw],
        }
      : url.includes(`/lockers/${LOCKER_ID}`)
        ? lockerRaw
        : { items: [] };

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        code: "SUCCESS",
        message: "ok",
        status: 200,
        timestamp: new Date().toISOString(),
        data,
      }),
    });
  });
};

const retryButton = (page: Page) =>
  page.getByRole("alert").getByRole("button");

const waitForMapError = async (page: Page) => {
  await expect(page.locator('[data-map-state="error"]')).toBeAttached();
};

test.use({
  locale: "ko-KR",
  permissions: ["geolocation"],
  geolocation: { latitude: 37.4979, longitude: 127.0276 },
});

test.beforeEach(async ({ page }) => {
  await stubFailedMap(page);
});

test("첫 방문이어도 지도 오류 안내 위에 환영 스낵바를 겹치지 않는다", async ({
  page,
}) => {
  await page.goto("/");
  await waitForMapError(page);

  await retryButton(page).click({ trial: true });
  await expect(page.getByText("반가워요!")).toHaveCount(0);
  // 띄우지 않았으니 본 것으로 기록하지도 않는다. 지도가 뜨는 다음 방문에 보인다.
  await page.waitForTimeout(500);
  await expect(page.getByText("반가워요!")).toHaveCount(0);
});

/** 오류 안내만 남았는지. 시트·카드·검색 바가 하나도 없고 버튼이 실제로 눌려야 한다. */
const expectOnlyMapError = async (page: Page) => {
  await waitForMapError(page);
  await expect(
    page.locator(
      "[data-bottom-sheet-surface], [data-desktop-list-panel], [data-desktop-detail-panel]",
    ),
  ).toHaveCount(0);
  await expect(page.getByLabel("검색어 입력")).toHaveCount(0);
  await retryButton(page).click({ trial: true });
};

const retryWithMapRestored = async (page: Page) => {
  await page.unroute(MAP_SDK_URL);
  await retryButton(page).click();
  await expect(page.locator('[data-map-state="ready"]')).toBeAttached();
};

const defineContextTests = () => {
  test("검색 결과에서 지도가 실패하면 오류 안내만 남고, 다시 시도하면 보던 목록이 돌아온다", async ({
    page,
  }) => {
    await page.goto(`/search?q=${encodeURIComponent(KEYWORD)}&desktop=1`);
    await expectOnlyMapError(page);
    expect(new URL(page.url()).searchParams.get("q")).toBe(KEYWORD);

    await retryWithMapRestored(page);

    await expect(page.getByText(LIST_LOCKER_NAME).first()).toBeVisible();
    expect(new URL(page.url()).searchParams.get("q")).toBe(KEYWORD);
  });

  test("보관함 상세에서 지도가 실패하면 오류 안내만 남고, 다시 시도하면 보던 상세가 돌아온다", async ({
    page,
  }) => {
    await page.goto(`/lockers/${LOCKER_ID}?desktop=1`);
    await expectOnlyMapError(page);
    expect(new URL(page.url()).pathname).toBe(`/lockers/${LOCKER_ID}`);

    await retryWithMapRestored(page);

    await expect(page.getByText(DETAIL_LOCKER_NAME).first()).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(`/lockers/${LOCKER_ID}`);
  });

  test("검색 입력 화면을 연 채 지도가 실패하면 입력 화면을 내리고 다시 시도를 누를 수 있다", async ({
    page,
  }) => {
    // 입력 화면을 열 때까지 SDK 요청을 붙들었다가 실패시킨다.
    let failMapSdk = () => {};
    const mapSdkFailure = new Promise<void>((resolve) => {
      failMapSdk = resolve;
    });
    await page.route(MAP_SDK_URL, async (route) => {
      await mapSdkFailure;
      await route.abort();
    });

    const searchOverlay = page.locator("[data-search-overlay]");
    await page.goto("/?desktop=1", { waitUntil: "commit" });
    /*
     * 검색 바는 포커스를 받을 때 열린다. 하이드레이션 전에 누르면 포커스만 남아 다시
     * 눌러도 열리지 않으므로, 포커스를 풀고 누른다. 앱이 SDK 인증을 5초만 기다려서
     * 간격을 짧게 둔다.
     */
    await expect(async () => {
      if (!(await searchOverlay.isVisible())) {
        const searchBar = page.getByLabel("검색어 입력").first();
        await searchBar.blur({ timeout: 500 });
        await searchBar.click({ timeout: 500 });
      }
      await expect(searchOverlay).toBeVisible({ timeout: 300 });
    }).toPass({ intervals: [100] });
    await expect(page.locator('[data-map-state="loading"]')).toBeAttached();

    failMapSdk();

    await expect(searchOverlay).toHaveCount(0);
    await expectOnlyMapError(page);
  });
};

test.describe("모바일", defineContextTests);

test.describe("데스크톱", () => {
  test.use({ viewport: DESKTOP_VIEWPORT, isMobile: false, hasTouch: false });
  defineContextTests();
});

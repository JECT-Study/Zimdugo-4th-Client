import { expect, test } from "@playwright/test";

/**
 * 보안 헤더가 응답 종류를 가리지 않고 붙는지 본다.
 *
 * 정적 파일, 프리렌더 문서, SSR 문서, 리다이렉트는 서로 다른 곳에서 답한다. 한 곳에만
 * 헤더를 넣으면 나머지가 조용히 빠진다. 여기서 보는 것은 프리뷰 서버이고, Vercel 은
 * `vite.config.ts` 의 `vercel.config.routes` 가 같은 값을 붙인다.
 */

const RESPONSES = [
  { name: "프리렌더된 홈", path: "/", status: 200 },
  { name: "서버가 그린 상세", path: "/lockers/500", status: 200 },
  { name: "정적 파일", path: "/manifest.json", status: 200 },
  { name: "서비스 워커", path: "/sw.js", status: 200 },
  { name: "없는 주소", path: "/no-such-page", status: 404 },
  { name: "리다이렉트", path: "/login", status: 307 },
] as const;

for (const { name, path, status } of RESPONSES) {
  test(`${name} 응답에 보안 헤더가 붙는다`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(status);

    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("geolocation=(self)");
    // 강제하는 정책은 iframe 차단뿐이다. 나머지는 위반만 남긴다.
    expect(headers["content-security-policy"]).toBe("frame-ancestors 'none'");
    expect(headers["content-security-policy-report-only"]).toContain(
      "default-src 'self'",
    );
  });
}

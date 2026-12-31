import { normalizeApiBaseUrl } from "./api-base-url.ts";
import { DEFAULT_UPLOAD_TARGET } from "./upload-file-to-upload-url.ts";

/**
 * 모든 응답(정적 파일, 프리렌더 문서, SSR, 리다이렉트)에 붙이는 보안 헤더.
 *
 * `vite.config.ts` 가 읽어 Vercel 라우트와 Nitro routeRules 에 넣는다. 빌드 설정에서
 * 불러오므로 `#/` 별칭과 `import.meta.env` 를 쓰지 않는다.
 */

interface SecurityHeadersOptions {
  /** 브라우저가 부르는 API 주소. */
  apiBaseUrl: string;
  /** 사진 업로드 서버를 바꾼 배포의 호스트(`VITE_UPLOAD_HOST`). */
  uploadHost?: string;
}

type CspDirectives = Record<string, readonly string[]>;

/** GA4 가 측정값을 보내는 곳. 지역에 따라 하위 도메인이 갈린다. */
const GOOGLE_ANALYTICS_SOURCES = [
  "https://*.googletagmanager.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
] as const;

/**
 * 네이버 지도 SDK 가 타일·스타일·글꼴을 받는 곳.
 *
 * 스킴을 적지 않는다. SDK 는 페이지와 같은 스킴으로 부르는데, 적지 않으면 https
 * 페이지에서는 https 만, `http://localhost` 에서는 http 도 허용돼 로컬에서도 같은
 * 정책으로 위반을 볼 수 있다.
 */
const NAVER_MAP_RESOURCE_SOURCES = [
  "*.map.naver.net",
  "static.naver.net",
  "*.pstatic.net",
] as const;

/**
 * 네이버 지도 SDK 가 부르는 API. 순서대로 인증·스타일 설정, 좌표→주소 변환,
 * SDK 가 자기 상태를 남기는 로그 서버다.
 */
const NAVER_MAP_API_SOURCES = [
  "oapi.map.naver.com",
  "maps.apigw.ntruss.com",
  "kr-col-ext.nelo.navercorp.com",
] as const;

const serializeCsp = (directives: CspDirectives) =>
  Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");

/**
 * 아직 막지 않고 위반만 브라우저 콘솔에 남기는 정책.
 *
 * 강제하기 전에 남은 일:
 * - `script-src` 의 'unsafe-inline'. GTM·기기 판별·플래그·하이드레이션 데이터가 인라인이다.
 *   홈은 빌드 때, 로케일 상세는 CDN 에 굳은 HTML 이 나가 요청마다 바뀌는 nonce 를 쓸 수 없다.
 * - 프로필 사진 출처. 서버가 소셜 로그인 제공자의 주소를 그대로 주면 `img-src` 에 걸린다.
 */
const createReportOnlyCsp = ({
  apiBaseUrl,
  uploadHost,
}: SecurityHeadersOptions) => {
  // 주소가 비었거나 잘못되면 앱은 상대 경로로 부른다. 그때는 'self' 로 충분하다.
  const normalizedApiBaseUrl = normalizeApiBaseUrl(apiBaseUrl);
  const apiOrigins = normalizedApiBaseUrl
    ? [new URL(normalizedApiBaseUrl).origin]
    : [];
  const uploadOrigin = `https://${uploadHost?.trim() || DEFAULT_UPLOAD_TARGET.hostname}`;

  return serializeCsp({
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
    "form-action": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      "https://*.googletagmanager.com",
      "openapi.map.naver.com",
      "oapi.map.naver.com",
      // 지도 스타일 정의를 JSONP 로 받는다.
      ...NAVER_MAP_RESOURCE_SOURCES,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      uploadOrigin,
      ...NAVER_MAP_RESOURCE_SOURCES,
      ...GOOGLE_ANALYTICS_SOURCES,
    ],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      ...apiOrigins,
      uploadOrigin,
      ...NAVER_MAP_API_SOURCES,
      ...NAVER_MAP_RESOURCE_SOURCES,
      ...GOOGLE_ANALYTICS_SOURCES,
    ],
    "frame-src": ["https://www.googletagmanager.com"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
  });
};

export const createSecurityHeaders = (
  options: SecurityHeadersOptions,
): Record<string, string> => ({
  // 이 앱을 iframe 으로 띄우는 곳은 없다. X-Frame-Options 는 frame-ancestors 를 모르는
  // 구형 브라우저용이다. frame-ancestors 말고는 아직 강제하지 않는다.
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy-Report-Only": createReportOnlyCsp(options),
  "X-Content-Type-Options": "nosniff",
  // 네이버 지도 키는 서비스 주소로 묶여 있다. 다른 출처에도 도메인까지는 보내야 하므로
  // no-referrer·same-origin 으로 좁히지 않는다. 경로와 검색어는 보내지 않는다.
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // 위치와 기기 방향 센서는 지도가 쓴다. 쓰지 않는 기능만 막는다.
  "Permissions-Policy": [
    "geolocation=(self)",
    "accelerometer=(self)",
    "gyroscope=(self)",
    "magnetometer=(self)",
    "camera=()",
    "microphone=()",
    "payment=()",
    "usb=()",
  ].join(", "),
});

import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { Analytics } from "@vercel/analytics/react";
import type { ReactNode } from "react";
import "@repo/ui/styles/global.css";
import { languageTag, m } from "@repo/i18n";
import { AppContainer } from "@repo/ui/components/layout/app-container";
import { AppShell } from "@repo/ui/components/layout/app-shell";
import {
  color,
  DARK_FIRST_PAINT_COLORS,
  FIRST_PAINT_ICON_COLORS,
} from "@repo/ui/tokens/color/color.css";
import { darkColorSchemeSelector } from "@repo/ui/tokens/color/color-scheme";
import { useMapColorScheme } from "#/entities/map/model/map-color-scheme-store";
import { useRedirectWhenUnauthenticated } from "#/features/auth/sign-in/hooks/useRedirectWhenUnauthenticated";
import { AuthRequirePopup } from "#/features/auth/sign-in/ui/AuthRequirePopup";
import { DesktopLoginModal } from "#/features/auth/sign-in/ui/DesktopLoginModal";
import { LoginResultModal } from "#/features/auth/sign-in/ui/LoginResultModal";
import { usePushDevice } from "#/features/locker-timer/hooks/usePushDevice";
import {
  getSeoLocale,
  getSeoSiteName,
} from "#/features/seo/model/localized-seo-head";
import { useBootstrapAuth } from "#/shared/hooks/useBootstrapAuth";
import { useIsomorphicLayoutEffect } from "#/shared/hooks/useIsomorphicLayoutEffect";
import { useLoginResultHandler } from "#/shared/hooks/useLoginResultHandler";
import { useResetAppScrollOnResize } from "#/shared/hooks/useResetAppScrollOnResize";
import { useServiceWorker } from "#/shared/hooks/useServiceWorker";
import {
  BASE_LOCALE,
  normalizeLocale,
  stripLocalePathPrefix,
} from "#/shared/i18n/locales";
import {
  APP_COLOR_SCHEME_SCRIPT,
  applyAppColorScheme,
  restoreAppColorSchemeAttribute,
  THEME_COLOR,
} from "#/shared/lib/app-color-scheme";
import {
  COMPACT_DEVICE_LAYOUT_SCRIPT,
  syncCompactDeviceAttribute,
} from "#/shared/lib/compact-device-layout";
import {
  DESKTOP_LAYOUT_FLAG_SCRIPT,
  restoreDesktopLayoutFlagAttribute,
} from "#/shared/lib/desktop-layout-flag";
import { SITE_ORIGIN } from "#/shared/lib/site-url";
import { isPathnameTransitionPending } from "#/shared/model/page-transition";
import { GtmBodyNoscript, GtmHeadScript } from "#/shared/ui/GtmContainer";
import { NotFoundComponent } from "#/shared/ui/NotFound";
import {
  PageTransitionContentBoundary,
  PageTransitionOverlay,
} from "#/shared/ui/PageTransitionOverlay";
import { RouteErrorComponent } from "#/shared/ui/RouteError";
import { mapAppContainer } from "./_map.css";

const GTM_CONTAINER_ID = import.meta.env.VITE_GTM_CONTAINER_ID;
const DEFAULT_OG_IMAGE_URL = `${SITE_ORIGIN}/images/og-default.png`;

/**
 * manifest 는 기본적으로 credentials 없이 요청된다. Vercel Deployment Protection 이
 * 걸린 배포에서는 그 요청만 인증을 통과하지 못해 vercel.com/sso-api 로 리다이렉트되고,
 * 다른 오리진이라 CORS 로 막혀 PWA 설치·아이콘이 동작하지 않는다.
 *
 * 보호가 걸린 배포에서만 켜지는 플래그다(vite.config.ts 의 VERCEL_ENV 판정).
 * 공개 배포에서는 아예 속성이 붙지 않는다.
 */
const MANIFEST_LINK = {
  rel: "manifest",
  href: "/manifest.json",
  ...(import.meta.env.VITE_MANIFEST_USE_CREDENTIALS
    ? { crossOrigin: "use-credentials" as const }
    : {}),
};

/** `var(--이름)` 꼴인 아이콘 토큰의 변수를 직접 정의하는 CSS 선언. */
const getIconColorDeclarations = (scheme: "light" | "dark") => {
  return Object.entries(FIRST_PAINT_ICON_COLORS[scheme])
    .map(([name, value]) => {
      const token = color.icon[name as keyof typeof color.icon];
      return `${token.slice(4, -1)}: ${value};`;
    })
    .join(" ");
};

const CRITICAL_LAYOUT_CSS = `
  *, ::before, ::after {
    box-sizing: border-box;
  }

  html,
  body {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
  }

  body {
    background-color: #f5f5f5;
  }

  :root {
    ${getIconColorDeclarations("light")}
  }

  ${darkColorSchemeSelector} {
    color-scheme: dark;
    ${getIconColorDeclarations("dark")}
    --first-paint-surface: ${DARK_FIRST_PAINT_COLORS.surface};
    --first-paint-border: ${DARK_FIRST_PAINT_COLORS.border};
    --first-paint-spinner: ${DARK_FIRST_PAINT_COLORS.spinner};
    --first-paint-muted: ${DARK_FIRST_PAINT_COLORS.muted};
    --first-paint-map: ${DARK_FIRST_PAINT_COLORS.map};
    --skeleton-base: ${DARK_FIRST_PAINT_COLORS.skeletonBase};
    --skeleton-highlight: ${DARK_FIRST_PAINT_COLORS.skeletonHighlight};
  }

  ${darkColorSchemeSelector} body {
    background-color: ${DARK_FIRST_PAINT_COLORS.page};
  }

  #app,
  #root {
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  html[data-scroll-page="true"],
  html[data-scroll-page="true"] body {
    height: auto;
    min-height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
  }

  html[data-scroll-page="true"] #root {
    height: auto;
    min-height: 100%;
    overflow: visible;
  }

  button,
  [role="button"] {
    font: inherit;
  }

  a {
    color: inherit;
    text-decoration: none;
  }
`;

type SeoHeadLocationContext = {
  location?: {
    publicHref?: string;
  };
};

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: (context) => {
    const { matches } = context;
    const publicHref = (context as SeoHeadLocationContext).location?.publicHref;
    const pathname = matches.at(-1)?.pathname ?? "/";
    const locale = getSeoLocale({
      publicHref,
      pathname,
      runtimeLocale: languageTag(),
    });
    const siteName = getSeoSiteName(locale);
    const title = m.seo_global_title({}, { locale });
    const description = m.seo_global_description({}, { locale });

    return {
      meta: [
        {
          charSet: "utf-8",
        },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        {
          title,
        },
        {
          name: "description",
          content: description,
        },
        {
          property: "og:site_name",
          content: siteName,
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          property: "og:image",
          content: DEFAULT_OG_IMAGE_URL,
        },
        {
          property: "og:image:secure_url",
          content: DEFAULT_OG_IMAGE_URL,
        },
        {
          property: "og:image:type",
          content: "image/png",
        },
        {
          property: "og:image:width",
          content: "1200",
        },
        {
          property: "og:image:height",
          content: "630",
        },
        {
          property: "og:image:alt",
          content: siteName,
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
        {
          name: "twitter:image",
          content: DEFAULT_OG_IMAGE_URL,
        },
        {
          name: "twitter:image:alt",
          content: siteName,
        },
        {
          name: "theme-color",
          content: THEME_COLOR.light,
        },
        // iOS Safari는 홈 화면에 추가된 PWA에서만 웹 푸시를 허용하므로
        // 설치형 실행에 필요한 메타를 함께 내려준다.
        {
          name: "mobile-web-app-capable",
          content: "yes",
        },
        {
          name: "apple-mobile-web-app-capable",
          content: "yes",
        },
        {
          name: "apple-mobile-web-app-status-bar-style",
          content: "default",
        },
        {
          name: "apple-mobile-web-app-title",
          content: "Zimdugo",
        },
        {
          name: "google-site-verification",
          content: "gpgSPQCFt-Gg188XTXUl8KrpB4gPuU6EH0b0i9OTlLE",
        },
        {
          name: "naver-site-verification",
          content: "afc6fa2a6561bcfafa769e5938396bb6e61fd894",
        },
      ],
      links: [
        MANIFEST_LINK,
        {
          rel: "icon",
          href: "/favicon.svg",
          type: "image/svg+xml",
        },
        {
          rel: "icon",
          href: "/favicon.ico",
          sizes: "any",
          type: "image/x-icon",
        },
        {
          rel: "icon",
          href: "/icons/favicon-16x16.png",
          sizes: "16x16",
          type: "image/png",
        },
        {
          rel: "icon",
          href: "/icons/favicon-32x32.png",
          sizes: "32x32",
          type: "image/png",
        },
        {
          rel: "apple-touch-icon",
          href: "/icons/apple-touch-icon-180x180.png",
          sizes: "180x180",
        },
      ],
    };
  },
  shellComponent: RootDocument,
  notFoundComponent: NotFoundComponent,
  errorComponent: RouteErrorComponent,
});

function RootDocument({ children }: { children: ReactNode }) {
  useBootstrapAuth();
  useLoginResultHandler();
  useRedirectWhenUnauthenticated();
  useServiceWorker();
  usePushDevice();

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isPageTransitionPending = useRouterState({
    select: (state) =>
      isPathnameTransitionPending({
        status: state.status,
        currentPathname: state.location.pathname,
        resolvedPathname:
          state.resolvedLocation?.pathname ?? state.matches.at(-1)?.pathname,
      }),
  });
  // paraglide 가 URL 우선 전략이라 서버와 클라이언트가 같은 값을 낸다.
  const lang = normalizeLocale(languageTag()) ?? BASE_LOCALE;
  const normalizedPath = stripLocalePathPrefix(pathname);
  const isDocumentScrollPage =
    normalizedPath === "/report" || normalizedPath.startsWith("/report/");

  useResetAppScrollOnResize(!isDocumentScrollPage);

  const { colorScheme, isColorSchemeResolved } = useMapColorScheme();

  // 하이드레이션이 실패해 html 을 다시 그리면 인라인 스크립트가 붙인 속성(기기 판별,
  // 데스크톱 플래그, 테마)이 지워진다. 그 마운트에서 그리기 전에 다시 붙인다. 정상
  // 하이드레이션에서는 속성이 그대로라 결과가 바뀌지 않는다.
  useIsomorphicLayoutEffect(() => {
    syncCompactDeviceAttribute();
    restoreDesktopLayoutFlagAttribute();
    restoreAppColorSchemeAttribute();
  }, []);

  // 저장값을 읽기 전의 colorScheme 은 임시값(light)이다. 그때 적용하면 인라인
  // 스크립트가 켜 둔 다크가 한 번 풀린다.
  useIsomorphicLayoutEffect(() => {
    if (isColorSchemeResolved) applyAppColorScheme(colorScheme);
  }, [colorScheme, isColorSchemeResolved]);

  /*
   * 지도 레이아웃(`/_map`) 아래 화면인지. 경로 문자열을 다시 나열하지 않고 라우트
   * 트리를 본다. 데스크톱에서 앱 틀의 폭 제한을 풀지 정하는 데만 쓴다.
   */
  const isMapPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === "/_map"),
  });

  return (
    <html
      lang={lang}
      data-scroll-page={isDocumentScrollPage ? "true" : undefined}
    >
      <head>
        <GtmHeadScript containerId={GTM_CONTAINER_ID} />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static bootstrap script marks compact physical devices before first paint
          dangerouslySetInnerHTML={{ __html: COMPACT_DEVICE_LAYOUT_SCRIPT }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static bootstrap script sets the desktop layout feature flag before first paint
          dangerouslySetInnerHTML={{ __html: DESKTOP_LAYOUT_FLAG_SCRIPT }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static bootstrap script applies the color scheme before first paint
          dangerouslySetInnerHTML={{ __html: APP_COLOR_SCHEME_SCRIPT }}
        />
        <style>{CRITICAL_LAYOUT_CSS}</style>
        <HeadContent />
      </head>
      <body>
        <GtmBodyNoscript containerId={GTM_CONTAINER_ID} />
        <AppContainer
          mode={isDocumentScrollPage ? "document" : "app"}
          className={
            isMapPage || isDocumentScrollPage ? mapAppContainer : undefined
          }
        >
          <PageTransitionContentBoundary isBlocked={isPageTransitionPending}>
            <AppShell mode={isDocumentScrollPage ? "document" : "app"}>
              {children}
            </AppShell>
          </PageTransitionContentBoundary>
          <PageTransitionOverlay isActive={isPageTransitionPending} />
        </AppContainer>
        <TanStackRouterDevtools position="bottom-right" />
        <ReactQueryDevtools buttonPosition="bottom-left" />
        <Scripts />
        <AuthRequirePopup />
        <DesktopLoginModal />
        <LoginResultModal />
        <Analytics />
      </body>
    </html>
  );
}

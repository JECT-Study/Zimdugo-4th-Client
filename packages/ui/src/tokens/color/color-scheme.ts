/**
 * 다크 테마를 켜는 html 속성.
 *
 * 속성이 "dark" 로 붙어 있을 때만 다크 토큰이 적용된다. 붙이는 쪽은 앱이다
 * (apps/web 의 app-color-scheme 참고). 붙이지 않는 앱은 늘 라이트로 보인다.
 */
export const COLOR_SCHEME_ATTRIBUTE = "data-color-scheme";

/** `:root` 보다 구체적이라 선언 순서와 무관하게 라이트 토큰을 덮는다. */
export const darkColorSchemeSelector =
  `html[${COLOR_SCHEME_ATTRIBUTE}="dark"]` as const;

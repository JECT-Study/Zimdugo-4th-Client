export type LegalReturnSearch = {
  returnTo?: string;
  step?: number;
};

const isSafeReturnPath = (path: string): boolean =>
  path.startsWith("/") && !path.startsWith("//") && !path.includes("://");

export const parseLegalReturnSearch = (
  search: Record<string, unknown>,
): LegalReturnSearch => {
  const returnTo =
    typeof search.returnTo === "string" && isSafeReturnPath(search.returnTo)
      ? search.returnTo
      : undefined;
  const step = search.step === "2" || search.step === 2 ? 2 : undefined;

  // 버린 값도 키를 남긴다. 라우터가 검증 전 값 위에 이 결과를 덮어쓰므로, 키를 빼면
  // 거른 외부 주소가 그대로 화면까지 간다.
  return { returnTo, step: returnTo ? step : undefined };
};

export const buildLegalReturnSearch = (
  returnTo: string,
  step?: number,
): LegalReturnSearch => ({
  returnTo,
  ...(step === 2 ? { step: 2 } : {}),
});

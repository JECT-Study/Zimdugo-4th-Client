import { describe, expect, it } from "vitest";
import { createSecurityHeaders } from "./security-headers";

const API_BASE_URL = "https://api.zimdugo.com";

const getReportOnlySources = (
  directive: string,
  options: Parameters<typeof createSecurityHeaders>[0] = {
    apiBaseUrl: API_BASE_URL,
  },
) => {
  const policy =
    createSecurityHeaders(options)["Content-Security-Policy-Report-Only"];
  const entry = policy
    .split("; ")
    .map((part) => part.split(" "))
    .find(([name]) => name === directive);
  return entry?.slice(1) ?? [];
};

describe("createSecurityHeaders", () => {
  it("다른 사이트가 이 앱을 iframe 으로 띄우지 못하게 한다", () => {
    const headers = createSecurityHeaders({ apiBaseUrl: API_BASE_URL });
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Content-Security-Policy"]).toBe("frame-ancestors 'none'");
  });

  it("지도가 쓰는 위치와 기기 방향 센서는 막지 않는다", () => {
    const policy = createSecurityHeaders({ apiBaseUrl: API_BASE_URL })[
      "Permissions-Policy"
    ];
    for (const feature of [
      "geolocation",
      "accelerometer",
      "gyroscope",
      "magnetometer",
    ]) {
      expect(policy).toContain(`${feature}=(self)`);
    }
  });

  it("API 주소에서 출처만 떼어 연결을 허용한다", () => {
    expect(
      getReportOnlySources("connect-src", {
        apiBaseUrl: "https://api.example.com/base/",
      }),
    ).toContain("https://api.example.com");
  });

  it("API 주소가 비어 있어도 빌드를 깨지 않고 나머지 출처를 지킨다", () => {
    const sources = getReportOnlySources("connect-src", { apiBaseUrl: "" });
    expect(sources).toContain("'self'");
    expect(sources).not.toContain("");
  });

  it("업로드 서버를 바꾸면 사진을 올리고 보여 주는 출처가 함께 바뀐다", () => {
    const options = {
      apiBaseUrl: API_BASE_URL,
      uploadHost: "uploads.example.com",
    };
    for (const directive of ["connect-src", "img-src"]) {
      const sources = getReportOnlySources(directive, options);
      expect(sources).toContain("https://uploads.example.com");
      expect(sources).not.toContain(
        "https://objectstorage.ap-osaka-1.oraclecloud.com",
      );
    }
  });
});

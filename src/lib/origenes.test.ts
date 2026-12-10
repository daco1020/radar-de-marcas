import { describe, expect, it } from "vitest";
import { origenPermitido, sitioPermitido } from "./origenes";

const URL_LOVABLE = "https://radar-de-marcas-rea.lovable.app/_serverFn/abc";

describe("CSRF origins", () => {
  it("accepts the custom domain calling through the lovable.app host", () => {
    expect(origenPermitido("https://reamarketing.co", URL_LOVABLE)).toBe(true);
    expect(sitioPermitido("cross-site", "https://reamarketing.co", URL_LOVABLE)).toBe(true);
  });
  it("accepts the same origin", () => {
    expect(origenPermitido("http://localhost:8080", "http://localhost:8080/_serverFn/x")).toBe(
      true,
    );
    expect(sitioPermitido("same-origin", null, URL_LOVABLE)).toBe(true);
  });
  it("rejects other sites", () => {
    expect(origenPermitido("https://evil.example", URL_LOVABLE)).toBe(false);
    expect(origenPermitido("https://other-app.lovable.app", URL_LOVABLE)).toBe(false);
    expect(sitioPermitido("cross-site", "https://evil.example", URL_LOVABLE)).toBe(false);
    expect(sitioPermitido("cross-site", null, URL_LOVABLE)).toBe(false);
  });
});

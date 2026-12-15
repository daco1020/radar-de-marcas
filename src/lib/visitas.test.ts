import { describe, expect, it } from "vitest";
import { dispositivo, esBot, leerUtm, referenteExterno } from "./visitas";

describe("visit tracking helpers", () => {
  it("spots bots and headless browsers", () => {
    expect(esBot("Mozilla/5.0 (compatible; Googlebot/2.1)", false)).toBe(true);
    expect(esBot("Mozilla/5.0 HeadlessChrome/120", false)).toBe(true);
    expect(esBot("Mozilla/5.0 (Macintosh) Safari/605", true)).toBe(true);
    expect(esBot("Mozilla/5.0 (iPhone) Safari/605", false)).toBe(false);
  });
  it("buckets screen width into a device", () => {
    expect(dispositivo(390)).toBe("mobile");
    expect(dispositivo(800)).toBe("tablet");
    expect(dispositivo(1440)).toBe("desktop");
  });
  it("reads utm tags and ref", () => {
    expect(leerUtm("?utm_source=linkedin&utm_medium=social&utm_campaign=launch")).toEqual({
      source: "linkedin",
      medium: "social",
      campaign: "launch",
    });
    expect(leerUtm("?ref=producthunt")).toEqual({ source: "producthunt" });
    expect(leerUtm("")).toEqual({});
  });
  it("keeps only external referrers, without query strings", () => {
    expect(referenteExterno("https://www.google.com/search?q=x", "reamarketing.co")).toBe(
      "https://www.google.com/search",
    );
    expect(referenteExterno("https://reamarketing.co/blog", "reamarketing.co")).toBeNull();
    expect(referenteExterno("https://www.reamarketing.co/", "reamarketing.co")).toBeNull();
    expect(referenteExterno("", "reamarketing.co")).toBeNull();
    expect(referenteExterno("not a url", "reamarketing.co")).toBeNull();
  });
});

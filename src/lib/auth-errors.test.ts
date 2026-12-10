import { describe, expect, it } from "vitest";
import { mensajeAuth } from "./auth-errors";

describe("mensajeAuth", () => {
  it("explains a weak password by code and by text", () => {
    expect(mensajeAuth({ code: "weak_password", message: "x" })).toMatch(/public leaks/);
    expect(
      mensajeAuth({
        message: "Password is known to be weak and easy to guess, please choose a different one.",
      }),
    ).toMatch(/public leaks/);
  });

  it("keeps the minimum length", () => {
    expect(mensajeAuth({ message: "Password should be at least 8 characters." })).toBe(
      "Your password must be at least 8 characters long.",
    );
  });

  it("never returns the raw Supabase text", () => {
    expect(mensajeAuth({ message: "Something unexpected" })).toBe(
      "That didn't work. Please try again.",
    );
    expect(mensajeAuth(null, "Wrong email or password.")).toBe("Wrong email or password.");
  });
  it("says when the service can't be reached", () => {
    expect(mensajeAuth({ status: 503, message: "Service Unavailable" })).toMatch(/can't reach/);
    expect(mensajeAuth({ name: "AuthRetryableFetchError", message: "Failed to fetch" })).toMatch(
      /can't reach/,
    );
  });
});

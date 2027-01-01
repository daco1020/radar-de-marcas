import { describe, expect, it } from "vitest";
import { leerEnlace } from "./recuperacion";

describe("enlace de recuperación", () => {
  it("reconoce el enlace bueno y el vencido", () => {
    expect(leerEnlace("#access_token=x&type=recovery")).toBe("valido");
    expect(leerEnlace("#error=access_denied&error_code=otp_expired")).toBe("vencido");
  });
  it("ignora lo demás", () => {
    expect(leerEnlace("")).toBeNull();
    expect(leerEnlace("#producto")).toBeNull();
    expect(leerEnlace("#type=recovery")).toBeNull();
    expect(leerEnlace("#access_token=x&type=signup")).toBeNull();
  });
});

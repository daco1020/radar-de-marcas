import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { MonthRangePicker } from "./MonthRangePicker";

function Harness({ inicial = "2026-10_2026-11" }: { inicial?: string }) {
  const [p, setP] = useState(inicial);
  return (
    <>
      <MonthRangePicker value={p} onChange={setP} />
      <output data-testid="p">{p}</output>
    </>
  );
}
const mes = (n: string) => screen.getByRole("button", { name: new RegExp(`^${n} 2026`) });
const valor = () => screen.getByTestId("p").textContent;

describe("MonthRangePicker", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 26)); // 26 nov 2026
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("elige un rango con dos clics", () => {
    render(<Harness />);
    fireEvent.click(mes("March"));
    expect(valor()).toBe("2026-03_2026-03");
    fireEvent.click(mes("May"));
    expect(valor()).toBe("2026-03_2026-05");
  });

  it("recorta a 3 meses y acepta el orden inverso", () => {
    render(<Harness />);
    fireEvent.click(mes("January"));
    fireEvent.click(mes("June"));
    expect(valor()).toBe("2026-01_2026-03");
    fireEvent.click(mes("August"));
    fireEvent.click(mes("July"));
    expect(valor()).toBe("2026-07_2026-08");
  });

  it("no deja elegir meses que no han empezado", () => {
    render(<Harness />);
    expect((mes("December") as HTMLButtonElement).disabled).toBe(true);
    expect((mes("November") as HTMLButtonElement).disabled).toBe(false);
  });

  it("los atajos eligen los últimos meses completos, sin el mes en curso", () => {
    render(<Harness inicial="2026-03_2026-03" />);
    fireEvent.click(screen.getByRole("button", { name: "Last 3 months" }));
    expect(valor()).toBe("2026-08_2026-10");
    expect(screen.queryByText(/The current month is partial/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Last month" }));
    expect(valor()).toBe("2026-10_2026-10");
  });

  it("avisa si se elige a mano el mes en curso", () => {
    render(<Harness inicial="2026-03_2026-03" />);
    fireEvent.click(mes("October"));
    fireEvent.click(mes("November"));
    expect(valor()).toBe("2026-10_2026-11");
    expect(screen.getByText(/The current month is partial/)).toBeTruthy();
  });

  it("en 2026 no muestra el selector de año", () => {
    render(<Harness />);
    expect(screen.queryByRole("group", { name: "Year" })).toBeNull();
  });

  it("desde 2027 deja cambiar de año y elegir sus meses", () => {
    vi.setSystemTime(new Date(2027, 0, 15));
    render(<Harness inicial="2026-11_2026-12" />);
    expect((mes("December") as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "2027" }));
    const ene = screen.getByRole("button", { name: "January 2027" });
    expect(ene.getAttribute("aria-pressed")).toBe("false");
    expect(
      (screen.getByRole("button", { name: /^February 2027/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.click(ene);
    fireEvent.click(ene);
    expect(valor()).toBe("2027-01_2027-01");
    expect(screen.getByText(/same months of 2026/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Last 2 months" }));
    expect(valor()).toBe("2026-11_2026-12");
    expect((mes("November") as HTMLButtonElement).getAttribute("aria-pressed")).toBe("true");
  });

  it("a comienzos de año esconde los atajos que no caben en el año", () => {
    vi.setSystemTime(new Date(2027, 1, 10));
    render(<Harness inicial="2027-01_2027-01" />);
    expect(screen.getByRole("button", { name: "Last month" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Last 3 months" })).toBeNull();
  });
});

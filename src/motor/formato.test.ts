import { describe, expect, it } from "vitest";
import { precio, usd, usdr } from "./formato";

describe("usd", () => {
  it("rounds by size", () => {
    expect(usd(23)).toBe("USD 23");
    expect(usd(6634)).toBe("USD 6,630");
    expect(usd(57_812)).toBe("USD 57,800");
    expect(usd(1_200_000)).toBe("USD 1.2 million");
    expect(usd(2_000_000)).toBe("USD 2 million");
    expect(usd(14_600_000)).toBe("USD 15 million");
  });
  it("formats ranges", () => expect(usdr(8, 62)).toBe("USD 8 to USD 62"));
  it("converts Colombian store prices at COP 4,000", () => expect(precio(120_000)).toBe("USD 30"));
});

import { describe, expect, it } from "vitest";
import { formatGrowth, formatNumber } from "./format";

describe("formatNumber", () => {
  it("formats large values with suffixes", () => {
    expect(formatNumber(1500)).toBe("1.5K");
    expect(formatNumber(2500000)).toBe("2.5M");
    expect(formatNumber(1200000000)).toBe("1.2B");
  });

  it("handles nullish values", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatNumber(undefined)).toBe("—");
  });
});

describe("formatGrowth", () => {
  it("shows signed growth", () => {
    expect(formatGrowth(1000000, 500000)).toBe("+500.0K");
    expect(formatGrowth(500000, 1000000)).toBe("-500,000");
  });
});

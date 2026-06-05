import { describe, expect, it } from "vitest";
import {
  findColumn,
  normalizeHeader,
  parseBooleanValue,
  parseNumericValue,
} from "./utils";

describe("normalizeHeader", () => {
  it("lowercases and normalizes separators", () => {
    expect(normalizeHeader("Player_Name")).toBe("player name");
    expect(normalizeHeader("  MIGHT  ")).toBe("might");
  });
});

describe("findColumn", () => {
  it("finds columns by alias", () => {
    const headers = ["Player Name", "Total Might", "Kills"];
    expect(findColumn(headers, ["player", "name"])).toBe(0);
    expect(findColumn(headers, ["might", "power"])).toBe(1);
    expect(findColumn(headers, ["missing"])).toBe(-1);
  });
});

describe("parseNumericValue", () => {
  it("parses plain numbers and suffixes", () => {
    expect(parseNumericValue(52000000)).toBe(52000000);
    expect(parseNumericValue("52M")).toBe(52000000);
    expect(parseNumericValue("1.2B")).toBe(1200000000);
    expect(parseNumericValue("500k")).toBe(500000);
    expect(parseNumericValue("1,234")).toBe(1234);
  });

  it("returns null for invalid values", () => {
    expect(parseNumericValue("")).toBeNull();
    expect(parseNumericValue(null)).toBeNull();
    expect(parseNumericValue("n/a")).toBeNull();
  });
});

describe("parseBooleanValue", () => {
  it("recognizes common truthy values", () => {
    expect(parseBooleanValue("yes")).toBe(true);
    expect(parseBooleanValue("X")).toBe(true);
    expect(parseBooleanValue("no")).toBe(false);
    expect(parseBooleanValue(0)).toBe(false);
  });
});

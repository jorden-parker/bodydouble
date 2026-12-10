import { describe, expect, it } from "vitest";
import { quarterOf, recentQuarters } from "./quarters";

describe("quarterOf", () => {
  it.each([
    ["2026-12-10", { label: "Q4 2026", from: "2026-10-01", to: "2026-12-31" }],
    ["2026-01-01", { label: "Q1 2026", from: "2026-01-01", to: "2026-03-31" }],
    ["2026-06-30", { label: "Q2 2026", from: "2026-04-01", to: "2026-06-30" }],
    ["2026-08-15", { label: "Q3 2026", from: "2026-07-01", to: "2026-09-30" }],
  ])("puts %s in its calendar quarter", (day, expected) => {
    expect(quarterOf(day)).toEqual(expected);
  });
});

describe("recentQuarters", () => {
  it("lists the current quarter first, going back across the year", () => {
    expect(recentQuarters("2026-02-01", 3).map((quarter) => quarter.label)).toEqual([
      "Q1 2026",
      "Q4 2025",
      "Q3 2025",
    ]);
  });
});

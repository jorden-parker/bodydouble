import { describe, expect, it } from "vitest";
import type { Step } from "@/lib/types";
import { hunkElementId } from "./hunk-index";
import { numberStops } from "./stop-numbers";

const STEP: Step = {
  id: "core:src/client.ts:0",
  title: "client.ts",
  role: "core",
  reason: "The main logic.",
  changedLines: 9,
  files: [
    { path: "src/client.ts", hunkIndexes: [0, 2] },
    { path: "src/load.ts", hunkIndexes: [1] },
  ],
};

describe("numberStops", () => {
  it("numbers the hunks of a step in reading order, across its files", () => {
    const stops = numberStops(STEP, 2);
    expect(stops.get(hunkElementId("src/client.ts", 0))).toBe("2.1");
    expect(stops.get(hunkElementId("src/client.ts", 2))).toBe("2.2");
    expect(stops.get(hunkElementId("src/load.ts", 1))).toBe("2.3");
    expect(stops.size).toBe(3);
  });

  it("gives a hunk outside the step no number", () => {
    expect(numberStops(STEP, 2).get(hunkElementId("src/client.ts", 1))).toBeUndefined();
  });
});

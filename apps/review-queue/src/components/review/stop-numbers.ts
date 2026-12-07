import type { Step } from "@/lib/types";
import { hunkElementId } from "./hunk-index";

export function numberStops(step: Step, stepNumber: number): ReadonlyMap<string, string> {
  const hunkIds = step.files.flatMap((file) =>
    file.hunkIndexes.map((index) => hunkElementId(file.path, index)),
  );
  return new Map(hunkIds.map((hunkId, position) => [hunkId, `${stepNumber}.${position + 1}`]));
}

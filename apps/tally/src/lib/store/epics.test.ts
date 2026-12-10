import { beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "./database";
import { loadEpicProgress, replaceEpicProgress, type EpicProgress } from "./epics";

function epicProgress(overrides: Partial<EpicProgress> = {}): EpicProgress {
  return {
    id: "7",
    name: "Billing",
    url: "https://app.shortcut.com/acme/epic/7",
    totalStories: 10,
    doneByMe: 2,
    inProgressByMe: 1,
    ...overrides,
  };
}

describe("epic progress store", () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = openDatabase(":memory:");
  });

  it("round-trips epics sorted by name", () => {
    const search = epicProgress({ id: "9", name: "Search" });
    const billing = epicProgress();

    replaceEpicProgress(db, [search, billing]);

    expect(loadEpicProgress(db)).toEqual([billing, search]);
  });

  it("replaces the epics stored by the last sync", () => {
    replaceEpicProgress(db, [epicProgress()]);
    replaceEpicProgress(db, [epicProgress({ id: "9", name: "Search" })]);

    expect(loadEpicProgress(db).map((epic) => epic.id)).toEqual(["9"]);
  });
});

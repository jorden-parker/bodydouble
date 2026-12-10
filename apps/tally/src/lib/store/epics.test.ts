import { beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "./database";
import { loadEpics, replaceEpics, type Epic } from "./epics";

function epic(overrides: Partial<Epic> = {}): Epic {
  return {
    id: "7",
    name: "Billing",
    url: "https://app.shortcut.com/acme/epic/7",
    stories: [
      { id: "21", title: "[WEB] Invoice page", stateType: "done", isMine: true, storyType: "bug" },
      { id: "90", title: "Someone else's", stateType: null, isMine: false, storyType: null },
    ],
    ...overrides,
  };
}

describe("epics store", () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = openDatabase(":memory:");
  });

  it("round-trips epics sorted by name, with their stories in order", () => {
    const search = epic({ id: "9", name: "Search", stories: [] });
    const billing = epic();

    replaceEpics(db, [search, billing]);

    expect(loadEpics(db)).toEqual([billing, search]);
  });

  it("replaces the epics stored by the last sync", () => {
    replaceEpics(db, [epic()]);
    replaceEpics(db, [epic({ id: "9", name: "Search" })]);

    expect(loadEpics(db).map((item) => [item.id, item.stories.length])).toEqual([["9", 2]]);
  });
});

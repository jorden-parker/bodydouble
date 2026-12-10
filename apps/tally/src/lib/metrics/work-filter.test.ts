import { describe, expect, it } from "vitest";
import type { WorkItem } from "@/lib/store/work";
import { makeEpic, makeSettings } from "@/test/fake-api";
import { workReport } from "./work";
import { applyFilter, describeFilter, type WorkCondition, type WorkFilter } from "./work-filter";

function item(overrides: Partial<WorkItem>): WorkItem {
  return {
    source: "github",
    kind: "pr_merged",
    externalId: "pr-1",
    occurredAt: "2026-10-27T16:00:00Z",
    repo: "acme/api",
    title: "Ship it",
    url: "https://github.com/acme/api/pull/4",
    startedAt: null,
    points: null,
    storyType: null,
    additions: 120,
    deletions: 30,
    changedFiles: 4,
    ...overrides,
  };
}

function ticket(externalId: string, title: string, storyType = "feature"): WorkItem {
  return item({
    source: "shortcut",
    kind: "story_completed",
    externalId,
    title,
    url: `https://app.shortcut.com/acme/story/${externalId}`,
    repo: null,
    points: 3,
    storyType,
    additions: null,
    deletions: null,
    changedFiles: null,
  });
}

const search = {
  id: "9",
  name: "Search",
  url: "https://app.shortcut.com/acme/epic/9",
  stories: [
    {
      id: "31",
      title: "[API] Index",
      stateType: "done" as const,
      isMine: true,
      storyType: "chore",
    },
  ],
};

const FULL = workReport({
  items: [
    item({ title: "[WEB] Fix login" }),
    item({ externalId: "pr-2", title: "[API] Rate limit", url: "x/pull/5" }),
    item({ externalId: "pr-3", title: "[WEB][WIP] Spike", url: "x/pull/6" }),
    ticket("21", "[WEB] Invoice page"),
    ticket("24", "[WEB] Receipt email", "bug"),
    ticket("31", "[API] Index", "chore"),
    ticket("40", "Loose end"),
  ],
  openItems: [],
  epics: [makeEpic(), search],
  settings: makeSettings(),
  period: { from: "2026-10-01", to: "2026-10-31" },
});

function filtered(match: WorkFilter["match"], ...conditions: WorkCondition[]) {
  return applyFilter(FULL, { match, conditions });
}

const titles = (rows: { title: string }[]) => rows.map((row) => row.title);

describe("applyFilter", () => {
  it("keeps tickets outside every epic out of an epic condition", () => {
    const result = filtered("all", { field: "epic", value: "billing" });

    expect(titles(result.tickets)).not.toContain("Loose end");
  });

  it("leaves the report alone with no conditions, or only blank ones", () => {
    expect(filtered("all")).toBe(FULL);
    expect(filtered("all", { field: "title", value: "  " })).toBe(FULL);
  });

  it("keeps work matching every condition, judging PRs by their title conditions only", () => {
    const result = filtered(
      "all",
      { field: "epic", value: "billing" },
      { field: "title", value: "[web]" },
      { field: "titleExcludes", value: "[wip]" },
    );

    expect(titles(result.prs)).toEqual(["[WEB] Fix login"]);
    expect(titles(result.tickets)).toEqual(["[WEB] Invoice page", "[WEB] Receipt email"]);
    expect(result.totals).toMatchObject({ prsMerged: 1, ticketsCompleted: 2 });
    expect(result.epics.map((epic) => [epic.id, titles(epic.stories)])).toEqual([
      ["7", ["[WEB] Invoice page", "[WEB] Receipt email"]],
    ]);
  });

  it("keeps work matching any condition", () => {
    const result = filtered(
      "any",
      { field: "title", value: "[api]" },
      { field: "epic", value: "Bill" },
    );

    expect(titles(result.prs)).toEqual(["[API] Rate limit"]);
    expect(titles(result.tickets)).toEqual([
      "[WEB] Invoice page",
      "[WEB] Receipt email",
      "[API] Index",
    ]);
    expect(result.epics.map((epic) => epic.id)).toEqual(["7", "9"]);
  });

  it("matches several epics with any", () => {
    const result = filtered(
      "any",
      { field: "epic", value: "billing" },
      { field: "epic", value: "SEARCH" },
    );

    expect(titles(result.tickets)).toEqual([
      "[WEB] Invoice page",
      "[WEB] Receipt email",
      "[API] Index",
    ]);
  });

  it("filters tickets and epic stories by type and by state", () => {
    const bugs = filtered("all", { field: "storyType", value: "bug" });
    expect(titles(bugs.tickets)).toEqual(["[WEB] Receipt email"]);
    expect(bugs.epics.map((epic) => titles(epic.stories))).toEqual([["[WEB] Receipt email"]]);

    const started = filtered("all", { field: "state", value: "started" });
    expect(started.tickets).toEqual([]);
    expect(started.epics.map((epic) => titles(epic.stories))).toEqual([["[WEB] Receipt email"]]);
  });

  it("describes the active conditions", () => {
    const result = filtered(
      "all",
      { field: "epic", value: "Billing" },
      { field: "title", value: "[WEB]" },
      { field: "titleExcludes", value: "[WIP]" },
      { field: "storyType", value: "bug" },
      { field: "state", value: "done" },
    );

    expect(result.filterSummary).toBe(
      'Only work matching all of: epic name contains "Billing", title contains "[WEB]", title does not contain "[WIP]", ticket type is "bug", state is "done".',
    );
  });
});

describe("describeFilter", () => {
  it("joins the conditions with any when matching any", () => {
    expect(
      describeFilter({
        match: "any",
        conditions: [
          { field: "epic", value: "Billing" },
          { field: "epic", value: "Search" },
        ],
      }),
    ).toBe('Only work matching any of: epic name contains "Billing", epic name contains "Search".');
  });
});

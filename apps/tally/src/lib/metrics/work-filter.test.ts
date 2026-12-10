import { describe, expect, it } from "vitest";
import type { WorkItem } from "@/lib/store/work";
import { makeEpic, makeSettings } from "@/test/fake-api";
import { workReport } from "./work";
import {
  applyFilter,
  describeFilter,
  type ConditionLine,
  type WorkCondition,
  type WorkFilter,
} from "./work-filter";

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
    ticket("23", "Invoice export"),
    ticket("24", "[WEB] Receipt email", "bug"),
    ticket("31", "[API] Index", "chore"),
    ticket("40", "Loose end"),
  ],
  openItems: [],
  epics: [makeEpic(), search],
  settings: makeSettings(),
  period: { from: "2026-10-01", to: "2026-10-31" },
  today: "2026-10-31",
});

const ALL_PULL_REQUESTS = ["[WEB] Fix login", "[API] Rate limit", "[WEB][WIP] Spike"];

function line(match: ConditionLine["match"], ...conditions: WorkCondition[]): ConditionLine {
  return { match, conditions };
}

function filteredByLines(match: WorkFilter["match"], ...lines: ConditionLine[]) {
  return applyFilter(FULL, { match, lines });
}

function filtered(match: ConditionLine["match"], ...conditions: WorkCondition[]) {
  return filteredByLines("any", line(match, ...conditions));
}

const titles = (rows: { title: string }[]) => rows.map((row) => row.title);

const mineInEpics = (report: typeof FULL) =>
  report.epics.map((epic) => [epic.name, titles(epic.stories.filter((story) => story.isMine))]);

describe("applyFilter", () => {
  it("leaves the report alone with no lines, or only blank ones", () => {
    expect(filteredByLines("any")).toBe(FULL);
    expect(filtered("all")).toBe(FULL);
    expect(filtered("all", { field: "title", value: "  " })).toBe(FULL);
  });

  it("hides nothing when a line only names an epic", () => {
    expect(filtered("all", { field: "epic", value: "billing" })).toBe(FULL);
  });

  it("hides only the named epic's work that fails the rest of the line", () => {
    const result = filtered(
      "all",
      { field: "epic", value: "billing" },
      { field: "title", value: "[web]" },
    );

    expect(titles(result.tickets)).toEqual([
      "[WEB] Invoice page",
      "[WEB] Receipt email",
      "[API] Index",
      "Loose end",
    ]);
    expect(titles(result.prs)).toEqual(ALL_PULL_REQUESTS);
    expect(result.totals).toMatchObject({ prsMerged: 3, ticketsCompleted: 4 });
    expect(mineInEpics(result)).toEqual([
      ["Billing", ["[WEB] Invoice page", "[WEB] Receipt email"]],
      ["Search", ["[API] Index"]],
    ]);
    expect(result.epics[0].stories).toHaveLength(2);
  });

  it("narrows several epics named on one line joined with or", () => {
    const result = filtered(
      "any",
      { field: "epic", value: "billing" },
      { field: "epic", value: "SEARCH" },
      { field: "storyType", value: "bug" },
    );

    expect(titles(result.tickets)).toEqual(["[WEB] Receipt email", "Loose end"]);
    expect(titles(result.prs)).toEqual(ALL_PULL_REQUESTS);
    expect(mineInEpics(result)).toEqual([["Billing", ["[WEB] Receipt email"]]]);
  });

  it("gives each epic its own line", () => {
    const result = filteredByLines(
      "any",
      line("all", { field: "epic", value: "billing" }, { field: "title", value: "[web]" }),
      line("all", { field: "epic", value: "search" }, { field: "storyType", value: "feature" }),
    );

    expect(titles(result.tickets)).toEqual([
      "[WEB] Invoice page",
      "[WEB] Receipt email",
      "Loose end",
    ]);
    expect(result.epics.map((epic) => epic.name)).toEqual(["Billing"]);
  });

  it("filters all work with a line that names no epic", () => {
    const result = filtered(
      "all",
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

  it("keeps work matching any condition on a line", () => {
    const result = filtered(
      "any",
      { field: "title", value: "[api]" },
      { field: "title", value: "invoice" },
    );

    expect(titles(result.prs)).toEqual(["[API] Rate limit"]);
    expect(titles(result.tickets)).toEqual(["[WEB] Invoice page", "Invoice export", "[API] Index"]);
  });

  it("keeps work matching every line, each line needing any of its conditions", () => {
    const result = filteredByLines(
      "all",
      line("any", { field: "title", value: "[web]" }, { field: "title", value: "[api]" }),
      line("any", { field: "storyType", value: "bug" }, { field: "storyType", value: "chore" }),
    );

    expect(titles(result.tickets)).toEqual(["[WEB] Receipt email", "[API] Index"]);
    expect(titles(result.prs)).toEqual(ALL_PULL_REQUESTS);
  });

  it("ignores a blank line beside a filled one", () => {
    const result = filteredByLines(
      "all",
      line("all", { field: "title", value: "" }),
      line("all", { field: "storyType", value: "bug" }),
    );

    expect(titles(result.tickets)).toEqual(["[WEB] Receipt email"]);
    expect(result.filterSummary).toBe('Filtered to: ticket type is "bug".');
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
      { field: "title", value: "[WEB]" },
      { field: "titleExcludes", value: "[WIP]" },
      { field: "storyType", value: "bug" },
      { field: "state", value: "done" },
    );

    expect(result.filterSummary).toBe(
      'Filtered to: title contains "[WEB]" and title does not contain "[WIP]" and ticket type is "bug" and state is "done".',
    );
  });
});

describe("describeFilter", () => {
  it("says which epics a line is limited to", () => {
    expect(
      describeFilter({
        match: "any",
        lines: [
          line(
            "any",
            { field: "epic", value: "Billing" },
            { field: "epic", value: "Search" },
            { field: "title", value: "[WEB]" },
            { field: "storyType", value: "bug" },
          ),
        ],
      }),
    ).toBe(
      'Filtered to: within epics named "Billing" or "Search", title contains "[WEB]" or ticket type is "bug".',
    );
  });

  it("brackets a line of several conditions when there are several lines", () => {
    expect(
      describeFilter({
        match: "any",
        lines: [
          line("all", { field: "epic", value: "Billing" }, { field: "title", value: "[WEB]" }),
          line("all", { field: "storyType", value: "bug" }),
          line("all", { field: "epic", value: "Search" }),
        ],
      }),
    ).toBe(
      'Filtered to: (within epics named "Billing", title contains "[WEB]") or ticket type is "bug".',
    );
  });
});

import { describe, expect, it } from "vitest";
import type { OpenItem } from "@/lib/store/open-items";
import type { Settings } from "@/lib/store/settings";
import type { WorkItem } from "@/lib/store/work";
import { makeEpic } from "@/test/fake-api";
import { cycleTimeMs, filterReport, groupByDay, workReport } from "./work";

const HOUR_MS = 60 * 60 * 1000;

const SETTINGS: Settings = {
  allowList: ["acme"],
  weekStart: 1,
  timeZone: "UTC",
  lastSyncedAt: null,
};

const PERIOD = { from: "2026-10-01", to: "2026-10-31" };

function pr(overrides: Partial<WorkItem> = {}): WorkItem {
  return {
    source: "github",
    kind: "pr_merged",
    externalId: "pr",
    occurredAt: "2026-10-27T16:00:00Z",
    repo: "acme/api",
    title: "Ship it",
    url: "https://github.com/acme/api/pull/4",
    startedAt: "2026-10-27T12:00:00Z",
    points: null,
    storyType: null,
    additions: 120,
    deletions: 30,
    changedFiles: 4,
    ...overrides,
  };
}

function ticket(overrides: Partial<WorkItem> = {}): WorkItem {
  return {
    source: "shortcut",
    kind: "story_completed",
    externalId: "21",
    occurredAt: "2026-10-29T09:00:00Z",
    repo: null,
    title: "Ship tally",
    url: "https://app.shortcut.com/acme/story/21",
    startedAt: "2026-10-29T07:00:00Z",
    points: 3,
    storyType: "feature",
    additions: null,
    deletions: null,
    changedFiles: null,
    ...overrides,
  };
}

function draft(overrides: Partial<OpenItem> = {}): OpenItem {
  return {
    source: "github",
    externalId: "draft",
    openedAt: "2026-10-28T08:00:00Z",
    isDraft: true,
    repo: "acme/api",
    title: "Work in progress",
    url: "https://github.com/acme/api/pull/8",
    reviewStatus: null,
    ...overrides,
  };
}

function report(items: WorkItem[], openItems: OpenItem[] = [], settings = SETTINGS) {
  return workReport({ items, openItems, epics: [], settings, period: PERIOD });
}

function review(overrides: Partial<WorkItem> = {}): WorkItem {
  return {
    ...pr(),
    kind: "pr_reviewed",
    externalId: "review-1",
    occurredAt: "2026-10-20T10:00:00Z",
    title: "Their change",
    url: "https://github.com/acme/web/pull/7",
    repo: "acme/web",
    startedAt: null,
    additions: null,
    deletions: null,
    changedFiles: null,
    ...overrides,
  };
}

describe("workReport reviews", () => {
  it("lists each reviewed PR once, at my latest review in the period, and counts them", () => {
    const result = report([
      review({ externalId: "review-2", occurredAt: "2026-10-22T10:00:00Z" }),
      review(),
      review({ externalId: "review-3", url: "https://github.com/acme/web/pull/8" }),
      review({ externalId: "too-early", occurredAt: "2026-09-20T10:00:00Z", url: "x/pull/9" }),
      review({ externalId: "blocked", repo: "stranger/lib", url: "y/pull/1" }),
    ]);

    expect(result.reviews.map((row) => [row.url, row.day])).toEqual([
      ["https://github.com/acme/web/pull/7", "2026-10-22"],
      ["https://github.com/acme/web/pull/8", "2026-10-20"],
    ]);
    expect(result.totals.prsReviewed).toBe(2);
    expect(result.prs).toEqual([]);
  });

  it("filters reviews by title too", () => {
    const result = filterReport(
      report([review(), review({ title: "[WEB] Nav", url: "z/pull/2" })]),
      "[web]",
    );

    expect(result.reviews.map((row) => row.title)).toEqual(["[WEB] Nav"]);
    expect(result.totals.prsReviewed).toBe(1);
  });
});

describe("filterReport", () => {
  const full = report(
    [
      pr({ title: "[WEB] Fix login" }),
      pr({ externalId: "pr-2", title: "[API] Rate limit", additions: 10 }),
      ticket({ title: "[web] Polish header" }),
      ticket({ externalId: "22", title: "Billing export", points: 5 }),
    ],
    [draft({ title: "[WEB] Draft nav" }), draft({ externalId: "d-2", title: "Other draft" })],
  );

  it("keeps work whose title contains the text, ignoring case, and totals only that", () => {
    const filtered = filterReport(full, "[web]");

    expect(filtered.prs.map((row) => row.title)).toEqual(["[WEB] Fix login"]);
    expect(filtered.tickets.map((row) => row.title)).toEqual(["[web] Polish header"]);
    expect(filtered.drafts.map((row) => row.title)).toEqual(["[WEB] Draft nav"]);
    expect(filtered.totals).toMatchObject({ prsMerged: 1, additions: 120, points: 3 });
    expect(filtered.titleFilter).toBe("[web]");
  });

  it("narrows each epic to its stories with the text, dropping epics with none", () => {
    const search = { ...makeEpic(), id: "9", name: "Search", stories: [] };
    const filtered = filterReport({ ...full, epics: [makeEpic(), search] }, "[web]");

    expect(
      filtered.epics.map((epic) => [epic.id, epic.stories.map((story) => story.title)]),
    ).toEqual([["7", ["[WEB] Invoice page", "[WEB] Receipt email"]]]);
  });

  it("keeps only the chosen epic and its tickets, leaving PRs alone", () => {
    const search = { ...makeEpic(), id: "9", name: "Search" };
    const filtered = filterReport({ ...full, epics: [makeEpic(), search] }, "", "7");

    expect(filtered.epics.map((epic) => epic.id)).toEqual(["7"]);
    expect(filtered.tickets.map((row) => row.externalId)).toEqual(["21"]);
    expect(filtered.totals.ticketsCompleted).toBe(1);
    expect(filtered.prs).toHaveLength(2);
    expect(filtered.epicFilter).toBe("Billing");
    expect(filtered.titleFilter).toBeUndefined();
  });

  it("applies the title filter inside the chosen epic", () => {
    const filtered = filterReport({ ...full, epics: [makeEpic()] }, "[web]", "7");

    expect(filtered.epics[0].stories.map((story) => story.title)).toEqual([
      "[WEB] Invoice page",
      "[WEB] Receipt email",
    ]);
    expect(filtered.tickets.map((row) => row.title)).toEqual(["[web] Polish header"]);
  });

  it("leaves the report alone when the text is blank", () => {
    expect(filterReport(full, "  ")).toBe(full);
  });
});

describe("cycleTimeMs", () => {
  it("measures from the start to the completion", () => {
    expect(cycleTimeMs(pr())).toBe(4 * HOUR_MS);
  });

  it("is null when the start is unknown", () => {
    expect(cycleTimeMs(pr({ startedAt: null }))).toBeNull();
  });
});

describe("groupByDay", () => {
  it("groups rows under their day, keeping the order the rows came in", () => {
    const rows = [
      { day: "2026-10-29", id: "a" },
      { day: "2026-10-29", id: "b" },
      { day: "2026-10-27", id: "c" },
    ];

    expect(groupByDay(rows)).toEqual([
      { day: "2026-10-29", rows: [rows[0], rows[1]] },
      { day: "2026-10-27", rows: [rows[2]] },
    ]);
  });

  it("is empty for no rows", () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe("workReport", () => {
  it("splits work into PRs and tickets, labelled with their day", () => {
    const result = report([ticket(), pr()]);

    expect(result.from).toBe("2026-10-01");
    expect(result.to).toBe("2026-10-31");
    expect(result.prs.map((item) => [item.title, item.day])).toEqual([["Ship it", "2026-10-27"]]);
    expect(result.tickets.map((item) => [item.title, item.day])).toEqual([
      ["Ship tally", "2026-10-29"],
    ]);
  });

  it("carries the epics through whatever the period", () => {
    const epics = [makeEpic()];

    const result = workReport({
      items: [],
      openItems: [],
      epics,
      settings: SETTINGS,
      period: PERIOD,
    });

    expect(result.epics).toEqual(epics);
  });

  it("totals size, points and types", () => {
    const { totals } = report([
      pr(),
      pr({ externalId: "pr-2", additions: 10, deletions: 5, changedFiles: 1 }),
      ticket(),
      ticket({ externalId: "22", points: 2, storyType: "bug" }),
      ticket({ externalId: "23", points: null, storyType: "bug" }),
    ]);

    expect(totals).toMatchObject({
      prsMerged: 2,
      additions: 130,
      deletions: 35,
      changedFiles: 5,
      ticketsCompleted: 3,
      points: 5,
      unestimatedTickets: 1,
      ticketsByType: [
        { key: "bug", count: 2 },
        { key: "feature", count: 1 },
      ],
    });
  });

  it("counts a zero-point ticket as estimated", () => {
    expect(report([ticket({ points: 0 })]).totals.unestimatedTickets).toBe(0);
  });

  it("takes the median cycle time, averaging the middle pair", () => {
    const { totals } = report([
      pr({ externalId: "a", startedAt: "2026-10-27T15:00:00Z" }),
      pr({ externalId: "b", startedAt: "2026-10-27T13:00:00Z" }),
      ticket({ externalId: "c", startedAt: "2026-10-29T08:00:00Z" }),
      ticket({ externalId: "d", startedAt: "2026-10-29T06:00:00Z" }),
      ticket({ externalId: "e", startedAt: "2026-10-28T09:00:00Z" }),
    ]);

    expect(totals.medianPrCycleMs).toBe(2 * HOUR_MS);
    expect(totals.medianTicketCycleMs).toBe(3 * HOUR_MS);
  });

  it("leaves missing details out instead of counting them as zero", () => {
    const { totals } = report([
      pr(),
      pr({
        externalId: "old",
        startedAt: null,
        additions: null,
        deletions: null,
        changedFiles: null,
      }),
      ticket({ startedAt: null, storyType: null }),
    ]);

    expect(totals.additions).toBe(120);
    expect(totals.prsWithoutSize).toBe(1);
    expect(totals.medianPrCycleMs).toBe(4 * HOUR_MS);
    expect(totals.medianTicketCycleMs).toBeNull();
    expect(totals.ticketsByType).toEqual([]);
  });

  it("has no median when there is no work", () => {
    expect(report([]).totals).toMatchObject({
      prsMerged: 0,
      medianPrCycleMs: null,
      medianTicketCycleMs: null,
    });
  });

  it("uses the configured time zone for the period edges", () => {
    const lateEvening = pr({ occurredAt: "2026-11-01T03:00:00Z" });

    expect(report([lateEvening]).prs).toEqual([]);
    expect(
      report([lateEvening], [], { ...SETTINGS, timeZone: "America/New_York" }).prs.map(
        (item) => item.day,
      ),
    ).toEqual(["2026-10-31"]);
  });

  it("hides PRs once their repo leaves the allow-list, but keeps tickets", () => {
    const result = report([pr({ repo: "stranger/lib" }), ticket()]);

    expect(result.prs).toEqual([]);
    expect(result.tickets).toHaveLength(1);
  });

  it("lists current allowed drafts whatever the period, and keeps them out of the totals", () => {
    const result = report(
      [],
      [
        draft({ openedAt: "2025-01-01T08:00:00Z", reviewStatus: "awaiting_review" }),
        draft({ externalId: "ready", isDraft: false }),
        draft({ externalId: "blocked", repo: "stranger/lib" }),
      ],
    );

    expect(result.drafts.map((item) => [item.externalId, item.day, item.reviewStatus])).toEqual([
      ["draft", "2025-01-01", "awaiting_review"],
    ]);
    expect(result.totals.prsMerged).toBe(0);
  });

  it("lists current allowed PRs up for review whatever the period, apart from drafts", () => {
    const result = report(
      [],
      [
        draft(),
        draft({
          externalId: "ready",
          isDraft: false,
          openedAt: "2025-01-01T08:00:00Z",
          reviewStatus: "awaiting_review",
        }),
        draft({ externalId: "blocked", isDraft: false, repo: "stranger/lib" }),
      ],
    );

    expect(
      result.upForReview.map((item) => [item.externalId, item.day, item.reviewStatus]),
    ).toEqual([["ready", "2025-01-01", "awaiting_review"]]);
    expect(result.totals.prsMerged).toBe(0);
  });
});

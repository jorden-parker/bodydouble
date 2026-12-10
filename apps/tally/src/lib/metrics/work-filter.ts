import type { EpicStory } from "@/lib/store/epics";
import { totalsOf, type WorkReport, type WorkRow } from "./work";

export const CONDITION_FIELDS = {
  title: "title contains",
  titleExcludes: "title does not contain",
  epic: "epic name contains",
  storyType: "ticket type is",
  state: "state is",
} as const;

export type ConditionField = keyof typeof CONDITION_FIELDS;

export type WorkCondition = { field: ConditionField; value: string };

export type WorkFilter = { match: "all" | "any"; conditions: WorkCondition[] };

type Candidate = {
  title: string;
  story: { epicName: string | null; storyType: string | null; stateType: string | null } | null;
};

function test({ field, value }: WorkCondition, { title, story }: Candidate): boolean | null {
  const needle = value.trim().toLowerCase();
  const titleHas = title.toLowerCase().includes(needle);
  if (field === "title") return titleHas;
  if (field === "titleExcludes") return !titleHas;
  if (story === null) return null;
  if (field === "epic") return story.epicName?.toLowerCase().includes(needle) ?? false;
  return { storyType: story.storyType, state: story.stateType }[field] === value;
}

function matches(filter: WorkFilter, candidate: Candidate): boolean {
  const results = filter.conditions
    .map((condition) => test(condition, candidate))
    .filter((result) => result !== null);
  if (results.length === 0) return true;
  return filter.match === "all" ? results.every(Boolean) : results.some(Boolean);
}

function activeConditions(filter: WorkFilter): WorkFilter {
  return { ...filter, conditions: filter.conditions.filter(({ value }) => value.trim() !== "") };
}

export function describeFilter(filter: WorkFilter): string {
  const parts = activeConditions(filter).conditions.map(
    ({ field, value }) => `${CONDITION_FIELDS[field]} "${value.trim()}"`,
  );
  return `Only work matching ${filter.match} of: ${parts.join(", ")}.`;
}

export function applyFilter(report: WorkReport, filter: WorkFilter): WorkReport {
  const active = activeConditions(filter);
  if (active.conditions.length === 0) return report;
  const epicOfStory = new Map(
    report.epics.flatMap((epic) => epic.stories.map((story) => [story.id, epic.name] as const)),
  );
  const keepPullRequests = <Row extends { title: string }>(rows: Row[]) =>
    rows.filter((row) => matches(active, { title: row.title, story: null }));
  const keepTicket = (row: WorkRow) =>
    matches(active, {
      title: row.title,
      story: {
        epicName: epicOfStory.get(row.externalId) ?? null,
        storyType: row.storyType,
        stateType: "done",
      },
    });
  const keepEpicStory = (epicName: string) => (story: EpicStory) =>
    matches(active, {
      title: story.title,
      story: { epicName, storyType: story.storyType, stateType: story.stateType },
    });
  const prs = keepPullRequests(report.prs);
  const reviews = keepPullRequests(report.reviews);
  const tickets = report.tickets.filter(keepTicket);
  return {
    ...report,
    totals: totalsOf(prs, tickets, reviews),
    prs,
    reviews,
    tickets,
    upForReview: keepPullRequests(report.upForReview),
    drafts: keepPullRequests(report.drafts),
    epics: report.epics
      .map((epic) => ({ ...epic, stories: epic.stories.filter(keepEpicStory(epic.name)) }))
      .filter((epic) => epic.stories.length > 0),
    filterSummary: describeFilter(active),
  };
}

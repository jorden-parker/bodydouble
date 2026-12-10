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

export type Match = "all" | "any";

export type ConditionLine = { match: Match; conditions: WorkCondition[] };

export type WorkFilter = { match: Match; lines: ConditionLine[] };

const JOINING_WORDS = { all: "and", any: "or" } as const;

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

function combine(match: Match, results: (boolean | null)[]): boolean | null {
  const applicable = results.filter((result) => result !== null);
  if (applicable.length === 0) return null;
  return match === "all" ? applicable.every(Boolean) : applicable.some(Boolean);
}

function matches(filter: WorkFilter, candidate: Candidate): boolean {
  const lineResults = filter.lines.map((line) =>
    combine(
      line.match,
      line.conditions.map((condition) => test(condition, candidate)),
    ),
  );
  return combine(filter.match, lineResults) ?? true;
}

function activeLines(filter: WorkFilter): WorkFilter {
  const lines = filter.lines
    .map((line) => ({
      ...line,
      conditions: line.conditions.filter(({ value }) => value.trim() !== ""),
    }))
    .filter((line) => line.conditions.length > 0);
  return { ...filter, lines };
}

export function describeFilter(filter: WorkFilter): string {
  const { lines } = activeLines(filter);
  const parts = lines.map((line) => {
    const conditions = line.conditions
      .map(({ field, value }) => `${CONDITION_FIELDS[field]} "${value.trim()}"`)
      .join(` ${JOINING_WORDS[line.match]} `);
    return lines.length > 1 && line.conditions.length > 1 ? `(${conditions})` : conditions;
  });
  return `Only work matching: ${parts.join(` ${JOINING_WORDS[filter.match]} `)}.`;
}

export function applyFilter(report: WorkReport, filter: WorkFilter): WorkReport {
  const active = activeLines(filter);
  if (active.lines.length === 0) return report;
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

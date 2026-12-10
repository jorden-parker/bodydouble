import type { EpicStory } from "@/lib/store/epics";
import { totalsOf, type WorkReport, type WorkRow } from "./work";

export const CONDITION_FIELDS = {
  title: "title contains",
  titleExcludes: "title does not contain",
  epic: "in epic named",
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

type Rule = WorkCondition & { field: Exclude<ConditionField, "epic"> };

const isRule = (condition: WorkCondition): condition is Rule => condition.field !== "epic";

const needleOf = ({ value }: WorkCondition) => value.trim().toLowerCase();

function test(rule: Rule, { title, story }: Candidate): boolean | null {
  const titleHas = title.toLowerCase().includes(needleOf(rule));
  if (rule.field === "title") return titleHas;
  if (rule.field === "titleExcludes") return !titleHas;
  if (story === null) return null;
  return { storyType: story.storyType, state: story.stateType }[rule.field] === rule.value;
}

function combine(match: Match, results: (boolean | null)[]): boolean | null {
  const applicable = results.filter((result) => result !== null);
  if (applicable.length === 0) return null;
  return match === "all" ? applicable.every(Boolean) : applicable.some(Boolean);
}

function isWithinNamedEpics(line: ConditionLine, { story }: Candidate): boolean {
  const namings = line.conditions.filter((condition) => !isRule(condition));
  if (namings.length === 0) return true;
  const epicName = story?.epicName?.toLowerCase();
  if (epicName === undefined) return false;
  const isNamedBy = (naming: WorkCondition) => epicName.includes(needleOf(naming));
  return line.match === "all" ? namings.every(isNamedBy) : namings.some(isNamedBy);
}

function testLine(line: ConditionLine, candidate: Candidate): boolean | null {
  if (!isWithinNamedEpics(line, candidate)) return null;
  return combine(
    line.match,
    line.conditions.filter(isRule).map((rule) => test(rule, candidate)),
  );
}

function matches(filter: WorkFilter, candidate: Candidate): boolean {
  return (
    combine(
      filter.match,
      filter.lines.map((line) => testLine(line, candidate)),
    ) ?? true
  );
}

function activeLines(filter: WorkFilter): WorkFilter {
  const lines = filter.lines
    .map((line) => ({
      ...line,
      conditions: line.conditions.filter(({ value }) => value.trim() !== ""),
    }))
    .filter((line) => line.conditions.some(isRule));
  return { ...filter, lines };
}

function describeLine(line: ConditionLine): string {
  const joiningWord = ` ${JOINING_WORDS[line.match]} `;
  const epicNames = line.conditions
    .filter((condition) => !isRule(condition))
    .map(({ value }) => `"${value.trim()}"`);
  const rules = line.conditions
    .filter(isRule)
    .map(({ field, value }) => `${CONDITION_FIELDS[field]} "${value.trim()}"`)
    .join(joiningWord);
  return epicNames.length === 0
    ? rules
    : `within epics named ${epicNames.join(joiningWord)}, ${rules}`;
}

export function describeFilter(filter: WorkFilter): string {
  const { lines } = activeLines(filter);
  const parts = lines.map((line) =>
    lines.length > 1 && line.conditions.length > 1 ? `(${describeLine(line)})` : describeLine(line),
  );
  return `Filtered to: ${parts.join(` ${JOINING_WORDS[filter.match]} `)}.`;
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

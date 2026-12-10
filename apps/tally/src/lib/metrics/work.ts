import type { Epic, EpicStory } from "@/lib/store/epics";
import type { OpenItem } from "@/lib/store/open-items";
import type { Settings } from "@/lib/store/settings";
import type { WorkItem } from "@/lib/store/work";
import { countByBucket, dayKey, type BucketCount } from "./buckets";
import { allowedEvents, openPullRequests, type DayRange } from "./summary";

export type WorkRow = WorkItem & { day: string };

export type ReviewRow = WorkRow & { reviewCount: number };

export type OpenRow = OpenItem & { day: string };

export type WorkTotals = {
  prsMerged: number;
  additions: number;
  deletions: number;
  changedFiles: number;
  prsWithoutSize: number;
  ticketsCompleted: number;
  points: number;
  unestimatedTickets: number;
  ticketsByType: BucketCount[];
  medianPrCycleMs: number | null;
  medianTicketCycleMs: number | null;
  prsReviewed: number;
  reviewsSubmitted: number;
  prsByRepo: BucketCount[];
  reviewsByRepo: BucketCount[];
};

export type WorkReport = DayRange & {
  daysCounted: number;
  totals: WorkTotals;
  prs: WorkRow[];
  reviews: ReviewRow[];
  tickets: WorkRow[];
  upForReview: OpenRow[];
  drafts: OpenRow[];
  epics: Epic[];
  filterSummary?: string;
};

export type WorkReportInput = {
  items: WorkItem[];
  openItems: OpenItem[];
  epics: Epic[];
  settings: Settings;
  period: DayRange;
  today: string;
};

export type DayGroup<Row> = { day: string; rows: Row[] };

export function groupByDay<Row extends { day: string }>(rows: Row[]): DayGroup<Row>[] {
  const groups: DayGroup<Row>[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last?.day === row.day) last.rows.push(row);
    else groups.push({ day: row.day, rows: [row] });
  }
  return groups;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysCountedIn(period: DayRange, today: string): number {
  const lastDay = today < period.to ? today : period.to;
  const span = Date.parse(`${lastDay}T00:00:00Z`) - Date.parse(`${period.from}T00:00:00Z`);
  return Math.max(0, Math.round(span / DAY_MS) + 1);
}

export function cycleTimeMs(item: WorkItem): number | null {
  if (item.startedAt === null) return null;
  return new Date(item.occurredAt).getTime() - new Date(item.startedAt).getTime();
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function medianCycleTime(items: WorkItem[]): number | null {
  return median(items.map(cycleTimeMs).filter((time) => time !== null));
}

function sum(values: (number | null)[]): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function countByRepo(rows: WorkRow[]): BucketCount[] {
  return countByBucket(
    rows.flatMap(({ repo }) => (repo === null ? [] : [repo])),
    (repo) => repo,
  );
}

function latestReviewOfEachPr(rows: WorkRow[]): ReviewRow[] {
  const reviewsByUrl = new Map<string, ReviewRow>();
  for (const row of rows) {
    if (row.kind !== "pr_reviewed") continue;
    const latest = reviewsByUrl.get(row.url);
    if (latest) latest.reviewCount += 1;
    else reviewsByUrl.set(row.url, { ...row, reviewCount: 1 });
  }
  return [...reviewsByUrl.values()];
}

export function totalsOf(prs: WorkRow[], tickets: WorkRow[], reviews: ReviewRow[]): WorkTotals {
  const typedTickets = tickets.flatMap(({ storyType }) => (storyType === null ? [] : [storyType]));
  return {
    prsMerged: prs.length,
    additions: sum(prs.map((pr) => pr.additions)),
    deletions: sum(prs.map((pr) => pr.deletions)),
    changedFiles: sum(prs.map((pr) => pr.changedFiles)),
    prsWithoutSize: prs.filter((pr) => pr.additions === null).length,
    ticketsCompleted: tickets.length,
    points: sum(tickets.map((ticket) => ticket.points)),
    unestimatedTickets: tickets.filter((ticket) => ticket.points === null).length,
    ticketsByType: countByBucket(typedTickets, (storyType) => storyType),
    medianPrCycleMs: medianCycleTime(prs),
    medianTicketCycleMs: medianCycleTime(tickets),
    prsReviewed: reviews.length,
    reviewsSubmitted: sum(reviews.map((review) => review.reviewCount)),
    prsByRepo: countByRepo(prs),
    reviewsByRepo: countByRepo(reviews),
  };
}

function epicsWorkedOn(epics: Epic[], finishedStoryIds: Set<string>, isRunning: boolean): Epic[] {
  const isMyWorkInPeriod = (story: EpicStory) => {
    if (!story.isMine) return false;
    return story.stateType === "done" ? finishedStoryIds.has(story.id) : isRunning;
  };
  return epics
    .map((epic) => ({
      ...epic,
      stories: epic.stories.map((story) => ({ ...story, isMine: isMyWorkInPeriod(story) })),
    }))
    .filter((epic) =>
      epic.stories.some(
        (story) => story.isMine && (story.stateType === "done" || story.stateType === "started"),
      ),
    );
}

export function workReport({
  items,
  openItems,
  epics,
  settings,
  period,
  today,
}: WorkReportInput): WorkReport {
  const { timeZone, allowList } = settings;
  const isInPeriod = ({ day }: { day: string }) => day >= period.from && day <= period.to;
  const rows = allowedEvents(items, allowList)
    .map((item) => ({ ...item, day: dayKey(item.occurredAt, timeZone) }))
    .filter(isInPeriod)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const prs = rows.filter((row) => row.kind === "pr_merged");
  const tickets = rows.filter((row) => row.kind === "story_completed");
  const reviews = latestReviewOfEachPr(rows);
  const open = openPullRequests(openItems, allowList)
    .map((item) => ({ ...item, day: dayKey(item.openedAt, timeZone) }))
    .filter(isInPeriod);
  return {
    ...period,
    daysCounted: daysCountedIn(period, today),
    totals: totalsOf(prs, tickets, reviews),
    prs,
    reviews,
    tickets,
    upForReview: open.filter((item) => !item.isDraft),
    drafts: open.filter((item) => item.isDraft),
    epics: epicsWorkedOn(
      epics,
      new Set(tickets.map((ticket) => ticket.externalId)),
      today >= period.from && today <= period.to,
    ),
  };
}

import type { Epic } from "@/lib/store/epics";
import type { OpenItem } from "@/lib/store/open-items";
import type { Settings } from "@/lib/store/settings";
import type { WorkItem } from "@/lib/store/work";
import { countByBucket, dayKey, type BucketCount } from "./buckets";
import { allowedEvents, openPullRequests, type DayRange } from "./summary";

export type WorkRow = WorkItem & { day: string };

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
};

export type WorkReport = DayRange & {
  totals: WorkTotals;
  prs: WorkRow[];
  reviews: WorkRow[];
  tickets: WorkRow[];
  upForReview: OpenRow[];
  drafts: OpenRow[];
  epics: Epic[];
  titleFilter?: string;
  epicFilter?: string;
};

export type WorkReportInput = {
  items: WorkItem[];
  openItems: OpenItem[];
  epics: Epic[];
  settings: Settings;
  period: DayRange;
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

function totalsOf(prs: WorkRow[], tickets: WorkRow[], reviews: WorkRow[]): WorkTotals {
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
  };
}

export function filterReport(report: WorkReport, titleText: string, epicId = ""): WorkReport {
  const needle = titleText.trim().toLowerCase();
  const epic = report.epics.find(({ id }) => id === epicId);
  if (needle === "" && epic === undefined) return report;
  const keep = <Row extends { title: string }>(rows: Row[]) =>
    rows.filter((row) => row.title.toLowerCase().includes(needle));
  const epicStoryIds = new Set(epic?.stories.map((story) => story.id));
  const prs = keep(report.prs);
  const tickets = keep(report.tickets).filter(
    (row) => epic === undefined || epicStoryIds.has(row.externalId),
  );
  const reviews = keep(report.reviews);
  return {
    ...report,
    totals: totalsOf(prs, tickets, reviews),
    prs,
    reviews,
    tickets,
    upForReview: keep(report.upForReview),
    drafts: keep(report.drafts),
    epics: (epic === undefined ? report.epics : [epic])
      .map((shown) => ({ ...shown, stories: keep(shown.stories) }))
      .filter((shown) => shown.stories.length > 0),
    titleFilter: needle === "" ? undefined : titleText.trim(),
    epicFilter: epic?.name,
  };
}

export function workReport({
  items,
  openItems,
  epics,
  settings,
  period,
}: WorkReportInput): WorkReport {
  const { timeZone, allowList } = settings;
  const rows = allowedEvents(items, allowList)
    .map((item) => ({ ...item, day: dayKey(item.occurredAt, timeZone) }))
    .filter(({ day }) => day >= period.from && day <= period.to)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const prs = rows.filter((row) => row.kind === "pr_merged");
  const tickets = rows.filter((row) => row.kind === "story_completed");
  const reviewedUrls = new Set<string>();
  const reviews = rows.filter((row) => {
    if (row.kind !== "pr_reviewed" || reviewedUrls.has(row.url)) return false;
    reviewedUrls.add(row.url);
    return true;
  });
  const open = openPullRequests(openItems, allowList).map((item) => ({
    ...item,
    day: dayKey(item.openedAt, timeZone),
  }));
  return {
    ...period,
    totals: totalsOf(prs, tickets, reviews),
    prs,
    reviews,
    tickets,
    upForReview: open.filter((item) => !item.isDraft),
    drafts: open.filter((item) => item.isDraft),
    epics,
  };
}

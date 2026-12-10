import { REVIEW_STATUS_LABELS } from "@/lib/review-status";
import type { Epic } from "@/lib/store/epics";
import { plural } from "@/lib/text";
import { countByBucket, type BucketCount } from "./buckets";
import {
  cycleTimeMs,
  groupByDay,
  type OpenRow,
  type WorkReport,
  type WorkRow,
  type WorkTotals,
} from "./work";

const HOUR_MS = 60 * 60 * 1000;
const HOURS_BEFORE_DAYS = 48;
const UNKNOWN = "—";
const SEPARATOR = " · ";
const PULL_REQUEST_URL = /\/pull\/(\d+)$/;

export function formatCycleTime(milliseconds: number | null): string {
  if (milliseconds === null) return UNKNOWN;
  const hours = milliseconds / HOUR_MS;
  if (hours < 1) return "under an hour";
  if (hours < HOURS_BEFORE_DAYS) return plural(Math.round(hours), "hour");
  return plural(Math.round(hours / 24), "day");
}

export function prNumber(url: string): string | null {
  const number = PULL_REQUEST_URL.exec(url)?.[1];
  return number === undefined ? null : `#${number}`;
}

function known(parts: (string | null)[]): string[] {
  return parts.filter((part): part is string => part !== null);
}

function cycleOf(verb: string, row: WorkRow): string | null {
  const cycleTime = cycleTimeMs(row);
  return cycleTime === null ? null : `${verb} in ${formatCycleTime(cycleTime)}`;
}

function sizeParts({ additions, deletions, changedFiles }: WorkRow): (string | null)[] {
  if (additions === null || deletions === null || changedFiles === null) return [];
  return [`+${additions} −${deletions}`, plural(changedFiles, "file")];
}

function pullRequestParts(row: WorkRow): (string | null)[] {
  return [row.repo, prNumber(row.url), ...sizeParts(row), cycleOf("merged", row)];
}

function ticketParts(row: WorkRow): (string | null)[] {
  const points = row.points === null ? null : plural(row.points, "point");
  return [`sc-${row.externalId}`, row.storyType, points, cycleOf("finished", row)];
}

function reviewParts(row: WorkRow): (string | null)[] {
  return [row.repo, prNumber(row.url)];
}

const PARTS_BY_KIND = {
  pr_merged: pullRequestParts,
  pr_reviewed: reviewParts,
  pr_created: reviewParts,
  story_completed: ticketParts,
};

export function detailParts(row: WorkRow): string[] {
  return known(PARTS_BY_KIND[row.kind](row));
}

function link({ title, url }: { title: string; url: string }): string {
  return `[${title.replace(/[[\]]/g, "\\$&")}](${url})`;
}

function workLine(row: WorkRow): string {
  return `- ${[link(row), ...detailParts(row)].join(SEPARATOR)}`;
}

function openLine(row: OpenRow): string {
  const status = row.reviewStatus === null ? null : REVIEW_STATUS_LABELS[row.reviewStatus];
  const parts = known([link(row), row.repo, `opened ${row.day}`, status?.toLowerCase() ?? null]);
  return `- ${parts.join(SEPARATOR)}`;
}

function shareOf(count: number, total: number): string {
  return `${total === 0 ? 0 : Math.round((count / total) * 100)}%`;
}

export function epicShares({ stories }: Epic): string {
  const mine = stories.filter((story) => story.isMine);
  const totalStories = stories.length;
  const doneByMe = mine.filter((story) => story.stateType === "done").length;
  const inProgressByMe = mine.filter((story) => story.stateType === "started").length;
  return [
    `${doneByMe} of ${totalStories} stories done by me (${shareOf(doneByMe, totalStories)})`,
    `${inProgressByMe} in progress (${shareOf(inProgressByMe, totalStories)})`,
  ].join(SEPARATOR);
}

function epicLine(epic: Epic): string {
  return `- ${[link({ title: epic.name, url: epic.url }), epicShares(epic)].join(SEPARATOR)}`;
}

export function repoCounts(counts: BucketCount[]): string | null {
  if (counts.length === 0) return null;
  return counts.map(({ key, count }) => `${key} ${count}`).join(", ");
}

function byRepo(counts: BucketCount[]): string | null {
  const listed = repoCounts(counts);
  return listed === null ? null : `by repo: ${listed}`;
}

function reviewTotals(totals: WorkTotals): string {
  return known([
    `PRs reviewed: ${totals.prsReviewed}`,
    totals.prsReviewed === 0 ? null : `${plural(totals.reviewsSubmitted, "review")} submitted`,
    byRepo(totals.reviewsByRepo),
  ]).join(SEPARATOR);
}

function pullRequestTotals(totals: WorkTotals): string {
  const size = `+${totals.additions} −${totals.deletions} across ${plural(totals.changedFiles, "file")}`;
  return known([
    `PRs merged: ${totals.prsMerged}`,
    totals.prsMerged === 0 ? null : size,
    medianOf(totals.medianPrCycleMs),
    byRepo(totals.prsByRepo),
  ]).join(SEPARATOR);
}

function ticketTotals(totals: WorkTotals): string {
  const types = totals.ticketsByType.map(({ key, count }) => plural(count, key)).join(", ");
  return known([
    `Tickets completed: ${totals.ticketsCompleted}`,
    totals.ticketsCompleted === 0 ? null : plural(totals.points, "point"),
    types === "" ? null : types,
    medianOf(totals.medianTicketCycleMs),
  ]).join(SEPARATOR);
}

function medianOf(milliseconds: number | null): string | null {
  return milliseconds === null ? null : `median cycle time ${formatCycleTime(milliseconds)}`;
}

function uncountedParts(totals: WorkTotals): string[] {
  return known([
    totals.prsWithoutSize === 0 ? null : `${plural(totals.prsWithoutSize, "PR")} without size data`,
    totals.unestimatedTickets === 0
      ? null
      : `${plural(totals.unestimatedTickets, "ticket")} without an estimate`,
  ]);
}

function summaryLines(totals: WorkTotals): string[] {
  const uncounted = uncountedParts(totals);
  return [
    `- ${pullRequestTotals(totals)}`,
    `- ${ticketTotals(totals)}`,
    `- ${reviewTotals(totals)}`,
    ...(uncounted.length === 0 ? [] : [`- Not counted: ${uncounted.join(", ")}`]),
  ];
}

export type Stat = { label: string; value: string; unit?: string };

export type StatGroup = { label: string; stats: Stat[]; notes: string[] };

const DAYS_PER_MONTH = 30;
const WHOLE_NUMBERS_FROM = 10;
const NEARLY_WHOLE = 0.05;

function wholeNumbers(amount: number): string {
  const nearest = Math.round(amount);
  if (amount >= WHOLE_NUMBERS_FROM || Math.abs(amount - nearest) < NEARLY_WHOLE) {
    return String(nearest);
  }
  return `${Math.floor(amount)} to ${Math.ceil(amount)}`;
}

function typicalAmount(total: number, count: number): string {
  return count <= 0 ? UNKNOWN : wholeNumbers(total / count);
}

function averageCycle(rows: WorkRow[]): string {
  const times = rows.map(cycleTimeMs).filter((time) => time !== null);
  const total = times.reduce((sum, time) => sum + time, 0);
  return formatCycleTime(times.length === 0 ? null : total / times.length);
}

function paceOf(label: string, total: number, daysCounted: number): Stat {
  if (daysCounted === 0) return { label, value: UNKNOWN };
  const eachWeek = (total * 7) / daysCounted;
  if (total === 0 || eachWeek >= 1) return { label, value: wholeNumbers(eachWeek), unit: "a week" };
  return {
    label,
    value: wholeNumbers((total * DAYS_PER_MONTH) / daysCounted),
    unit: "a month",
  };
}

function typicalPace({ totals, daysCounted }: WorkReport): StatGroup {
  return {
    label: "Typical pace",
    stats: [
      paceOf("PRs merged", totals.prsMerged, daysCounted),
      paceOf("PRs reviewed", totals.prsReviewed, daysCounted),
      paceOf("Tickets done", totals.ticketsCompleted, daysCounted),
      paceOf("Reviews submitted", totals.reviewsSubmitted, daysCounted),
      paceOf("Points", totals.points, daysCounted),
      paceOf("Lines changed", totals.additions + totals.deletions, daysCounted),
    ],
    notes: [`Averaged over ${plural(daysCounted, "day")} (${(daysCounted / 7).toFixed(1)} weeks)`],
  };
}

function perItemAverages({ totals, prs, tickets }: WorkReport): StatGroup {
  const sizedPrs = totals.prsMerged - totals.prsWithoutSize;
  const estimatedTickets = totals.ticketsCompleted - totals.unestimatedTickets;
  return {
    label: "Per item",
    stats: [
      {
        label: "Lines per PR",
        value: typicalAmount(totals.additions + totals.deletions, sizedPrs),
      },
      { label: "Files per PR", value: typicalAmount(totals.changedFiles, sizedPrs) },
      { label: "Points per ticket", value: typicalAmount(totals.points, estimatedTickets) },
      {
        label: "Reviews per reviewed PR",
        value: typicalAmount(totals.reviewsSubmitted, totals.prsReviewed),
      },
      { label: "Average PR cycle", value: averageCycle(prs) },
      { label: "Average ticket cycle", value: averageCycle(tickets) },
    ],
    notes: [],
  };
}

function reviewedAgainstMerged({ prsReviewed, prsMerged }: WorkTotals): Stat {
  return prsReviewed >= prsMerged
    ? { label: "PRs reviewed per PR merged", value: typicalAmount(prsReviewed, prsMerged) }
    : { label: "PRs merged per PR reviewed", value: typicalAmount(prsMerged, prsReviewed) };
}

function activity({ totals, prs, reviews, tickets }: WorkReport): StatGroup {
  const rows = [...prs, ...reviews, ...tickets];
  const days = countByBucket(rows, (row) => row.day);
  const busiest = days.reduce<BucketCount | null>(
    (best, day) => (best === null || day.count > best.count ? day : best),
    null,
  );
  return {
    label: "Activity",
    stats: [
      { label: "Active days", value: String(days.length) },
      { label: "Things per active day", value: typicalAmount(rows.length, days.length) },
      reviewedAgainstMerged(totals),
    ],
    notes:
      busiest === null ? [] : [`Busiest day ${busiest.key} with ${plural(busiest.count, "thing")}`],
  };
}

export function averageGroups(report: WorkReport): StatGroup[] {
  return [typicalPace(report), perItemAverages(report), activity(report)];
}

function averageLine({ label, stats, notes }: StatGroup): string {
  const parts = [
    ...stats.map(({ label: name, value, unit }) => known([name, value, unit ?? null]).join(" ")),
    ...notes,
  ];
  return `- ${label}: ${parts.join(SEPARATOR)}`;
}

export function leadSentence(totals: WorkTotals): string {
  return `${plural(totals.prsMerged, "PR")} merged, ${plural(totals.prsReviewed, "PR")} reviewed and ${plural(totals.ticketsCompleted, "ticket")} completed`;
}

function section(title: string, body: string): string {
  return `## ${title}\n\n${body === "" ? "None" : body}\n`;
}

function byDay(rows: WorkRow[]): string {
  return groupByDay(rows)
    .map(({ day, rows: dayRows }) => `### ${day}\n\n${dayRows.map(workLine).join("\n")}`)
    .join("\n\n");
}

export function workMarkdown(report: WorkReport): string {
  const { from, to, totals, prs, reviews, tickets, upForReview, drafts, epics } = report;
  const { filterSummary } = report;
  return [
    `# Work log: ${from} to ${to}\n`,
    `${leadSentence(totals)}.\n`,
    ...(filterSummary === undefined ? [] : [`${filterSummary}\n`]),
    section("Summary", summaryLines(totals).join("\n")),
    section("Averages", averageGroups(report).map(averageLine).join("\n")),
    section(`PRs merged (${prs.length})`, byDay(prs)),
    section(`PRs reviewed (${reviews.length})`, byDay(reviews)),
    section(`Tickets completed (${tickets.length})`, byDay(tickets)),
    section(`Epics (${epics.length})`, epics.map(epicLine).join("\n")),
    section(`Up for review (${upForReview.length})`, upForReview.map(openLine).join("\n")),
    section(`Drafts in progress (${drafts.length})`, drafts.map(openLine).join("\n")),
  ].join("\n");
}

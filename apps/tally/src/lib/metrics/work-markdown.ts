import { REVIEW_STATUS_LABELS } from "@/lib/review-status";
import type { Epic } from "@/lib/store/epics";
import { plural } from "@/lib/text";
import type { BucketCount } from "./buckets";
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
    section(`PRs merged (${prs.length})`, byDay(prs)),
    section(`PRs reviewed (${reviews.length})`, byDay(reviews)),
    section(`Tickets completed (${tickets.length})`, byDay(tickets)),
    section(`Epics (${epics.length})`, epics.map(epicLine).join("\n")),
    section(`Up for review (${upForReview.length})`, upForReview.map(openLine).join("\n")),
    section(`Drafts in progress (${drafts.length})`, drafts.map(openLine).join("\n")),
  ].join("\n");
}

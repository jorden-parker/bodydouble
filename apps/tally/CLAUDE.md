# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## Commands

Bun is the package manager and script runner; the runtime is Node 22.22.2+ (the
store needs `node:sqlite`).

```sh
bun run dev                                    # next dev on 127.0.0.1:4488
bun run test                                   # all tests, with coverage thresholds
bunx vitest run src/lib/sync.test.ts           # one file, no coverage
bunx vitest run src/lib/sync.test.ts -t "name" # one test by name
bunx vitest run --project node                 # one project: node (*.test.ts) or dom (*.test.tsx)
bun run typecheck
bun run lint
bun run fallow                                 # dead code and duplication
bun run verify                                 # test, typecheck, lint, fallow, build
bun run browser:check                          # load every page in headless Chrome
bun run browser:check /work --screenshots dir  # chosen paths, screenshots in dir
```

`browser:check` is how to verify the app in a browser. The request gate answers
403 to navigation from the Claude in Chrome extension, so don't use the
extension and don't loosen the gate. The script (`scripts/browser-check`) drives
the installed Google Chrome through `playwright-core`, signs in with the token
from the data directory, and for each path prints the HTTP status, console
errors, uncaught errors, failed requests and the Next.js error overlay, then
saves a full-page screenshot to read back. It exits 1 if any page has a problem.
It reuses a server already on port 4488, or starts `bun run dev` and stops it
afterwards. Loading the dashboard triggers the usual automatic sync.

`.claude/verify` is the finish check. The pre-commit hook runs lint-staged,
typecheck, lint, tests and `fallow --fail-on-issues`; commit-msg enforces
Conventional Commits. Coverage thresholds are in `vitest.config.ts` (90%
statements, functions and lines, 84% branches).

## Architecture

Tally is a single-user Next.js app bound to loopback. It shells out to CLIs for
all remote data, stores normalized rows in local SQLite, and computes every
metric on read.

**Request gate.** `src/proxy.ts` guards every route. It rejects non-loopback
hosts, cross-site fetches and non-JSON or cross-origin writes, then requires a
session cookie. At boot, `src/instrumentation.ts` issues a new random token,
writes it to the data directory and prints the login URL. A `?token=` visit is
exchanged for an HttpOnly cookie holding an HMAC of the token, never the token
itself. Restarting the server invalidates every session, because
`src/lib/access-token.ts` reads the token from disk on each check.

**Services seam.** `src/lib/server/services.ts` is the backend's interface:
`summary`, `work`, `sync`, `settings`, `updateSettings`. `createServices` takes
`SyncDependencies` (`db`, `run`, `shortcut`, `now`), so tests pass an in-memory
database and a fake `Runner`. `default-services.ts` wires the real ones and
caches them on `globalThis`. Route handlers in `src/app/api` stay thin and call
`getServices()`; `updateSettings` validates with zod and throws
`InvalidSettingsError`.

**Sync.** `src/lib/sync.ts` fetches a 60-day window (`SYNC_WINDOW_DAYS`), or
back to the start of the current calendar quarter when that is earlier
(`syncStartDay`, `src/lib/metrics/quarters.ts`).

- GitHub and Shortcut run independently, and failures are captured per source in
  `SyncResult.errors`. `lastSyncedAt` only advances when both succeed.
- The five GitHub searches travel in one request. `searchAll`
  (`src/lib/github/search.ts`) gathers the searches started in the same tick and
  sends them as one aliased GraphQL document, and does the same for each further
  page, so start searches together (`Promise.all`), never one after another.
  GitHub cuts a request off after about 10 seconds, so when the shared request
  times out (HTTP 502 or 504) `searchAll` sends those searches one request each
  and keeps doing so for that `Runner`, which is five requests a sync again.
- Each search is still settled separately. When GitHub answers only part of the
  request, the answered searches keep their data and `SyncResult.errors.github`
  names every search that failed. When the request itself fails, the message
  says nothing from GitHub was refreshed. `SyncResult.uncountedReviewRepos`
  names repos whose reviews the allow-list dropped; those events are never
  stored.
- GitHub sync is skipped while the allow-list is empty.
- To protect the GitHub rate limit, `createServices` shares one in-flight sync
  and returns the last result, flagged `isReused`, for `SYNC_COOLDOWN_MS` (2
  minutes) after a sync starts, or `RATE_LIMIT_COOLDOWN_MS` (15 minutes) when
  GitHub's error names a rate limit. `fetchLogin` asks `gh api user` once per
  `Runner`, and `searchAll` reads at most `MAX_SEARCH_PAGES` pages of 100. A
  sync is one GraphQL request when each search fits one page; a test in
  `sync.test.ts` pins that budget.
- Created and merged PRs come from one paged GraphQL search
  (`src/lib/github/search.ts`) over my PRs updated in the window, because
  `gh search prs` stops at 100 results, can't return PR size and spends the
  separate REST search limit. Open PRs use the same search to get
  `reviewDecision`, review counts and the branch name; my own open PRs and the
  PRs waiting on my review (`review-requested:` plus `reviewed-by:` minus those
  I last approved) both come back as `ReviewablePullRequest` with a derived
  `reviewStatus`.
- One `owner:<me> !is:archived` search fetches every story I own. All of them go
  to `assigned_stories` with their workflow state name, type (`backlog`,
  `unstarted`, `started`, `done`, from `/api/v3/workflows`) and position; the
  ones not in a `done` state become my assigned ticket cards. For each epic
  those stories belong to, `fetchEpics` (`src/lib/shortcut/epics.ts`) stores
  every unarchived story in the epic (title, state type, whether I own it) in
  `epics` and `epic_story_details` (story id, title, state and story type, and
  whether I own it), replaced each sync. Shares are computed on read, so the
  work log's filter narrows them.
- Tickets are stored in one `replaceTickets` after both sources settle: my
  assigned stories, stories completed in the window, and stories behind PRs I am
  reviewing. The last group's ids come from `storyIdsIn` over PR branch names
  and titles (`sc-1234`), and `linkPullRequests` attaches any PR that names a
  story Shortcut did not attach itself. Shortcut's own attachments win.
- All remote access goes through `Runner` (`src/lib/exec.ts`): `gh` for GitHub
  and `short api` for Shortcut. A failed command rejects with `CommandError`,
  which keeps the bare reason and what the command printed, because
  `gh api graphql` prints the searches it could answer before it exits 1. Every
  command is stopped after 120 seconds, and the Shortcut story search reads at
  most `MAX_STORY_PAGES` pages. `short` comes from `node_modules/.bin`, so start
  the server through `bun run`. The CLI uses its own `short install` credentials
  or an inherited `SHORTCUT_API_TOKEN`, which Next loads from `.env.local`.
- `createShortcutGet` keeps the `/api/v3/...` path shape and translates it to
  `short api` arguments.

**Storage.** `src/lib/store/database.ts` holds the schema, applied with
`CREATE TABLE IF NOT EXISTS` on open; there are no migrations. `events` is keyed
on `(source, kind, external_id)`, so `upsertEvents` is idempotent and re-syncing
overlapping windows is safe. The `replace…` writes delete and insert inside
`inTransaction`, so a write that fails part-way keeps the old rows. `settings`
is key/value. `snapshots` holds point-in-time counts (open PRs, requested
reviews, stories in progress) that have no history. `open_items` holds the
current open PRs and assigned stories, replaced per source on each successful
fetch. `draft_items` flags the open items that are drafts. `work_details` holds
PR size, ticket points and type, and start times for completed work, keyed on
`(source, external_id)`. `tickets` and `ticket_pull_requests` hold the current
ticket cards; `ticket_roles` says whether each is assigned, reviewing or
completed (with `completed_at`) and `ticket_owners` names the owners.
`assigned_stories` holds every unarchived story I own, for the `/tickets` page.
`pull_request_reviews` holds the review status per PR url and is joined onto
open items and ticket PRs on read, never stored per ticket. New data that needs
a new column goes in a new table, because `CREATE TABLE IF NOT EXISTS` can't
alter an existing one.

**Metrics.** `src/lib/metrics/summary.ts` `summarize` is a pure function of
events, snapshots, settings, range and `now`. Nothing derived is stored. The
allow-list is applied again here, so removing an entry hides already-synced
events. Day and week boundaries come from `buckets.ts` using the configured time
zone and week start. `completedTickets` lists the completed role whose
completion day falls in the current range. `src/lib/metrics/work.ts`
`workReport` does the same for the work log, over any date range and not limited
to the sync window. It leaves missing details out of totals rather than counting
them as zero. Each reviewed PR is one `ReviewRow` at my latest review, with
`reviewCount` for how many reviews I submitted on it; totals carry
`reviewsSubmitted` and the merged and reviewed PRs per repo. `daysCounted` is
the days of the period up to `today`, and `averageGroups` (`work-markdown.ts`)
turns a report, filtered or not, into the pace, per item and activity figures
(whole numbers only: a fractional average is shown as a range) shown on the page
and in the exports. Everything in the report is limited to the period: open PRs
are listed when opened in it (drafts under "Drafts in progress", the rest under
"Up for review"), and `epicsWorkedOn` keeps an epic only when I finished one of
its stories in the period or have one in progress while the period includes
today. In the report an epic story's `isMine` means mine and worked on in the
period, so shares count only that.

**Frontend.** Pages are thin; logic lives in `src/components`. Components take
optional `api` (`TallyApi`, `src/components/api.ts`) and `now` props that
default to the real implementations, and `src/test/fake-api.ts` provides the
test double. `src/test/answer-each-search.ts` lets a fake `Runner` that answers
one search at a time stand in for the bundled request. `/work` renders
`src/components/work/work-log.tsx`, which exports Markdown from
`src/lib/metrics/work-markdown.ts` and PDF. `applyFilter`
(`src/lib/metrics/work-filter.ts`) narrows the loaded report on the client by
the lines of conditions in `work-filter-bar.tsx` (each line has its own AND/OR
between its conditions, and one AND/OR joins the lines), recomputes totals and
epic shares, and sets `filterSummary`. An epic condition does not filter: it
limits its line to tickets and epic stories in an epic whose name contains the
value, ignoring case. A line says nothing about work outside its epics, so that
work is kept, and a line with only epic conditions is ignored. PRs are in no
epic, and ticket type and state conditions do not apply to them. PDF goes
through `window.print()` with the `@media print` rules in `src/app/neon.css`.
`/tickets` renders `src/components/tickets/assigned-tickets.tsx`, which filters
and groups by status through `src/lib/metrics/status-groups.ts`.
`use-dashboard.ts` owns dashboard state and triggers one automatic sync per load
when data is older than 10 minutes.

## Conventions

- Inject time and side effects (`now`, `Runner`, `db`, `TallyApi`) rather than
  importing them, so tests stay deterministic.
- Tests sit beside their source. Node tests are `*.test.ts` and component tests
  are `*.test.tsx`.
- Fixtures use placeholder orgs such as `acme`; this repository is public.
- The source has no code comments.
- Data lives in `~/.local/share/tally` unless `TALLY_DATA_DIR` is set. Keep the
  directory `0700` and its files `0600`.

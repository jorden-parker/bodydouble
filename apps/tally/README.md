# Tally

A personal productivity dashboard that runs on your own machine. Tally counts
the pull requests you reviewed, created and merged, and the Shortcut stories you
completed, then compares each period with the one before it.

It also shows what is open right now: your open pull requests, which it lists in
full, reviews requested from you, stories in progress, and every ticket assigned
to you.

The **Work log** page is your evidence of what you shipped. Pick any dates to
see every merged PR with its size and time to merge, every completed ticket with
its type, points and time to finish, and the PRs you opened in those dates that
are still open, split into those up for review and drafts. Nothing from outside
the dates is listed. Pick a calendar quarter from **Quarter** to jump to its
dates; sync always reaches back to the start of the current quarter, even past
60 days. The log also lists the PRs you reviewed, one line per PR, and counts
the reviews you submitted on them and the repos you reviewed in. Merged and
reviewed PRs are counted per repo too. An epic is listed only when you finished
one of its stories in the dates, or have one in progress while the dates include
today, and its share counts only those stories. Under the totals are three
groups of averages, all in whole numbers: an average between two numbers is
shown as a range, such as "1 to 2", and from 10 up it is rounded. **Typical
pace** gives PRs merged, PRs reviewed, tickets, reviews submitted, points and
lines changed a week, or a month for anything under one a week. It averages over
the days of the period that have passed, so a quarter still running is averaged
up to today. **Per item** gives lines and files per PR, points per ticket,
reviews per reviewed PR and the average cycle times, leaving out PRs with no
size and tickets with no estimate. **Activity** gives the days you merged,
reviewed or finished something, how much per active day, PRs reviewed per PR
merged (or the other way round when you merged more) and the busiest day. Each
Shortcut epic you own stories in is listed with the share of the epic's stories
you have finished and have in progress.

Use **Add condition** in the filters bar to narrow the log: title contains,
title does not contain, in epic named (type part of the name; known epics are
suggested), ticket type is and state is.

- **+** at the end of a line puts another condition on the same line. The
  **AND** between them means work must meet all of that line; click it to switch
  the line to **OR**.
- **Add line** starts another line. The **OR** between lines means work may
  match any line; click it to switch to **AND**.
- **×** removes a condition, a line goes with its last condition, and **Clear**
  removes everything.

A line that names an epic only applies inside that epic. `in epic named Billing`
AND `title contains [WEB]` hides Billing's stories that are not `[WEB]`, so
Billing's share is your `[WEB]` stories out of its `[WEB]` stories. Everything
else stays: tickets in other epics or in none, other epics' shares, merged PRs
and reviews. An epic on its own hides nothing. Give each epic its own line to
narrow several in different ways.

A line that names no epic applies to all work. Merged PRs and reviews are judged
by its title conditions only, because they have no ticket type or state. Totals
and exports follow the filter and say which conditions were applied.

Copy the report as Markdown, download it as Markdown, or choose **Download PDF**
and then "Save as PDF" in the print dialog.

## Requirements

- [Node.js](https://nodejs.org) 22.22.2 or later
- [Bun](https://bun.sh)
- [GitHub CLI](https://cli.github.com), signed in with `gh auth login`
- A Shortcut account, if you want ticket counts

## Getting started

```sh
git clone https://github.com/jorden-parker/tally.git
cd tally
bun install
bun run build
bun run start
```

Tally prints a link when it starts:

```text
Open Tally at http://127.0.0.1:4488/?token=...
```

Open that link. It signs your browser in, and a new link is issued each time the
server starts.

Then open **Settings** and add the GitHub owners or repositories to count, such
as `acme` or `acme/api`. Tally only reads GitHub activity for entries on this
list, so GitHub sync stays off until you add one. If you reviewed PRs in a repo
that is not on the list, the dashboard names that repo after each sync so you
can add it.

### Shortcut

To include tickets, run `bunx short install` once, then check it with
`bun run shortcut:whoami`. Setting `SHORTCUT_API_TOKEN` in `.env.local` also
works.

## How it works

Tally syncs the last 60 days (or the whole current quarter) of activity through
the `gh` and `short` command-line tools, so it uses their credentials and stores
no GitHub credentials of its own. It syncs when you open the dashboard if the
last sync is more than 10 minutes old, and **Sync now** runs one on demand.

Synced work is never deleted, so the work log grows past 60 days as you keep
using Tally. It can't show work from before your first sync's 60-day window.
Work first synced before size and points were recorded shows a dash, unless a
later sync still reaches it.

Data is kept in a SQLite database at `~/.local/share/tally/tally.db`. Set
`TALLY_DATA_DIR` to keep it somewhere else.

## Security

Tally is built for one person on one machine. It listens on `127.0.0.1` only,
rejects requests that do not use a loopback host, and requires the per-run token
for every request. The data directory, database and token file are readable only
by your account.

## Development

```sh
bun run dev        # start with hot reload on port 4488
bun run test       # run tests with coverage thresholds
bun run verify     # run tests, types, lint, fallow and a production build
bun run browser:check  # load every page in headless Chrome and report errors
```

`browser:check` needs Google Chrome. It signs in with the current token, saves a
screenshot of each page and exits with an error if a page fails to load or logs
an error.

Commits follow [Conventional Commits](https://www.conventionalcommits.org). The
pre-commit hook runs formatting, type checks, lint, tests and
[Fallow](https://github.com/fallow-rs/fallow).

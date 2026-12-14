# bodydouble

A Bun and Turborepo monorepo of small local web apps for developers who want help staying on task: one for reviewing GitHub pull requests, one for tracking your own work. Each app runs on your own machine, bound to `127.0.0.1`.

## Requirements

- Node.js 22.22.2 or later (the `engines` floor of both apps)
- Bun 1.3.14 (`packageManager` in `package.json`)
- GitHub CLI (`gh`), signed in with `gh auth login`

## Install

```sh
git clone https://github.com/jorden-parker/bodydouble.git
cd bodydouble
bun install
```

`bun install` also points git hooks at `.githooks` (the `prepare` script).

## Run

Development servers for every app, through Turborepo:

```sh
bun run dev
```

Or one app, from its folder:

```sh
cd apps/review-queue
bun run build
bun run start
```

Each app prints its own sign-in link with a per-run token when it starts.

## Usage

- `apps/review-queue` (port 4477): turns a pull request into a guided reading path of steps, keeps progress and notes across pauses, and submits the review through `gh`.
- `apps/tally` (port 4488): counts the pull requests you reviewed, created and merged and the Shortcut stories you completed, and lists your open work. See `apps/tally/README.md`.
- `packages/neon-pond`: shared stylesheet (`neon-pond.css`), used by `apps/tally`.

## Development

Run from the repository root. Turborepo runs each task in every app that defines it.

```sh
bun run test
bun run typecheck
bun run lint
bun run format:check
bun run build
```

Each app also has `bun run verify`, which runs its full check script (`.claude/verify`).

## Configuration

Optional environment variables, names only:

- `apps/tally`: `TALLY_DATA_DIR`
- `apps/review-queue`: `REVIEW_QUEUE_DB`, `REVIEW_QUEUE_TOKEN_FILE`, `REVIEW_QUEUE_LSP`, `REVIEW_QUEUE_LLM`, `REVIEW_QUEUE_LLM_BACKEND`, `REVIEW_QUEUE_LLM_URL`, `REVIEW_QUEUE_LLM_MODEL`, `OLLAMA_HOST`

Neither app needs any to start. See each app's `CLAUDE.md` for what they do.

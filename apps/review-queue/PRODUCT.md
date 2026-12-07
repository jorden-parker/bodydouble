# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers with ADHD who review GitHub pull requests. This is an open tool that
any such developer can install and run for themselves.

Each person runs their own copy on their own machine, with their own `gh` login.
There are no accounts, teams or shared state.

The situation: a review request arrives, the diff is large or unfamiliar, and
the reader gets interrupted. They need to start, keep their place, stop, and
come back later without paying the cost of starting again.

## Product Purpose

review-queue turns a pull request into a guided reading path. It orders the
changed files into steps, flags hotspots, keeps progress and notes across
pauses, and submits the review through the `gh` CLI.

Success means three outcomes, all confirmed and not ranked against each other:

- **Reviews get started and finished.** The reader always knows the next step,
  and can stop and resume without losing their place.
- **Deeper understanding.** The reader understands what the PR does and catches
  real problems.
- **Faster turnaround.** Review requests clear sooner and authors wait less.

## Positioning

A review is a path with a start, steps and an end, not a diff to scroll. The app
computes that path from the code itself (file classification, a tree-sitter
symbol index, hotspots) and remembers where the reader is on it.

It runs on the reader's machine against their own checkout of the PR, so real
language servers answer "where is this defined" and "who calls this" for any
identifier in the diff.

## Operating Context

- Runs locally with `bun run dev` at `http://review-queue.localhost:4477`, bound
  to `127.0.0.1`. A token link printed at startup signs the browser in.
- Needs the GitHub CLI installed and logged in, and Node 22.22.2 or later.
- The home page is the Queue: every PR appears once, in Up next, Continue, New
  commits, Waiting, or one of the folds Later, Bots, Posted and Archived.
- A review is three regions under one top bar: the path rail (Brief, each step,
  Wrap up), the centre (the current page), and the companion (Ask, Notes,
  Context).
- Reviews span sessions. The reader pauses, snoozes, returns after new commits,
  and re-reviews only what changed.
- An optional model, local through oMLX or Ollama or opt-in through the Claude
  Code CLI, writes the orientation, step explanations, answers in Ask and a
  summary draft.
- The review is posted to GitHub through `gh`, and the app keeps a receipt of
  each post.

## Capabilities and Constraints

Binding constraints, confirmed by the owner:

- **Local-only and private.** The app answers only on its own local host name.
  PR code stays on the machine. The one exception is the Claude Code backend,
  which the reader must choose, and which sends PR code to Anthropic.
- **Keyboard-first.** Every main action has a key (`j`/`k`, `s`, `e`, `r`, the
  `g` chords, `⌘K`). The help dialog is generated from the one table of keys.
- **Works with no model.** The reading path, hotspots, notes, navigation and
  submit all work when no model is running. The model adds to a review and never
  gates it.
- **Calm by default.** One notice at a time, status in plain words, progress
  always visible, and nothing that asks for attention unprompted.

Other facts from the code:

- PR code is untrusted. Language servers run with everything that could execute
  it turned off.
- Comment and review bodies are author-written. They render as Markdown only and
  stay out of every model prompt.
- Drafts are never listed in the Queue.
- The Bots fold lists Dependabot and Smartling PRs specifically.

Terminology in use: Queue, Up next, Continue, New commits, Waiting, Later, Bots,
Posted, Archived, Brief, step, Wrap up, hotspot, reading path, companion, Ask,
Notes, Context, peek, pin, snooze, wake, receipt.

Open decisions:

- **Name and local address.** The owner said: "It would be nice if it had a
  proper name/use portless like Tally does." Nothing is decided. "review-queue"
  and "Review Queue" are working names. Any change of host name must keep the
  security boundary in `src/proxy.ts`, which depends on the app having its own
  host name.
- **Install path for other developers.** The audience is any developer with
  ADHD, but the app has no README and no install guide yet.

## Brand Commitments

- On-screen name today: "Review Queue". It may change (see open decisions).
- Page description today: "Calm, structured pull request reviews."
- Voice: plain words. Waits and failures say what is happening and name the
  command to run when there is one.
- App icon: `src/app/icon.svg`.

## Evidence on Hand

- The working app and its test suite.
- Mock-ups in `.claude/mockups/review-queue-mockups.html` and a brainstorm in
  `.claude/brainstorm/`, both untracked.
- `CLAUDE.md` documents the architecture in full.

Absent, and not to be invented: testimonials, user counts, benchmarks, research
citations about ADHD, a licence, pricing, and any claim that the app is in use
by other people.

## Product Principles

1. **Always show the next step.** The reader never has to decide where to go
   from a blank start.
2. **Stopping is safe.** Progress, notes and place persist, so leaving costs
   nothing and returning lands where the reader left.
3. **The reader's code stays the reader's.** Local is the default. Sending code
   anywhere else is an explicit choice, stated in plain words.
4. **The model helps and never gates.** Every review can be read, understood and
   posted without it.
5. **Calm over clever.** One thing asks for attention at a time, and only when
   the reader's action caused it.

## Accessibility & Inclusion

ADHD is the primary need the product exists for, not an added accommodation.
That means low distraction, visible progress, small steps and safe interruption.

Every main action is reachable by keyboard, and the layout has a skip link. The
theme follows the system light or dark setting, and the shared stylesheet
honours `prefers-reduced-motion`.

No formal standard such as a WCAG level has been set. That is undecided.

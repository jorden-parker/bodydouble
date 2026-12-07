---
name: Review Queue
description:
  Gallery Route, a review as a walk through rooms, with a teal wall label per
  step and numbered stops for the changes.
colors:
  gallery-white: "#f2f2ef"
  gallery-recess: "#e9e9e5"
  frame-white: "#ffffff"
  plinth-grey: "#dcdcd7"
  hairline: "#b9bbb6"
  hairline-soft: "#d9d9d4"
  ink: "#121212"
  ink-muted: "#555958"
  ink-faint: "#666a69"
  feature-wall: "#0f5e63"
  feature-wall-deep: "#0b4a4e"
  on-wall: "#eff7f6"
  on-wall-muted: "#bcd6d5"
  on-wall-line: "#4d8b8f"
  teal-ink: "#0f5e63"
  highlight-yellow: "#f2c230"
  on-highlight: "#121212"
  vermilion: "#e4572e"
  vermilion-ink: "#b23a12"
  mint-ink: "#1f6b4a"
  mint-tint: "#e3f1ec"
  coral-tint: "#fbe7e1"
  amber-ink: "#7a5a00"
  amber-tint: "#fbefc4"
  wall-tint: "#dcebea"
  blue-ink: "#1e5a8a"
  blue-tint: "#dfeaf3"
  pink-ink: "#9c2f5f"
  pink-tint: "#f5e1ea"
  violet-ink: "#5b3f99"
  violet-tint: "#e8e2f4"
typography:
  numeral-route-current:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "4.75rem"
    fontWeight: 800
    lineHeight: "5.75rem"
    letterSpacing: "-0.03em"
    fontFeature: "tnum, lnum"
  numeral-route:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: "2.75rem"
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  numeral-stop:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  title-wall:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.75
rounded:
  sm: "2px"
  md: "2px"
  lg: "4px"
  xl: "4px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
  s-9: "96px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.frame-white}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-outline:
    backgroundColor: "{colors.frame-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-outline-hover:
    backgroundColor: "{colors.gallery-recess}"
  button-soft:
    backgroundColor: "{colors.frame-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.gallery-recess}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-ghost:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-ghost-hover:
    backgroundColor: "{colors.gallery-recess}"
    textColor: "{colors.ink}"
  button-destructive:
    textColor: "{colors.vermilion-ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  wall-label:
    backgroundColor: "{colors.feature-wall}"
    textColor: "{colors.on-wall}"
    rounded: "0px"
    width: "23.5rem"
    padding: "44px 36px"
  diff-frame:
    backgroundColor: "{colors.frame-white}"
    textColor: "{colors.ink}"
    rounded: "0px"
  stop-numeral-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.gallery-white}"
    typography: "{typography.numeral-stop}"
  route-numeral-current:
    textColor: "{colors.teal-ink}"
    typography: "{typography.numeral-route-current}"
---

# Design System: Review Queue

## Overview

**Creative North Star: "The Gallery Route"**

A review is a walk through rooms, drawn from exhibition wayfinding and wall
labels. One step holds the screen. A deep teal wall label introduces it, and its
changes hang beside it as numbered stops in white frames on a pale gallery
ground. The reader always knows which room they are in (a large numeral), why it
matters (the label), and what is left to check (yellow underlines). The numerals
are the navigation: the route strip, the stop numbers and the keyboard all move
room to room.

The mood is calm, exact and civic. Ink-black type, hairline frames with square
corners, one saturated wall, and a highlighter yellow used the way a curator
marks a plan. There is no ornament. Depth comes from colour fields (wall,
ground, frame), not shadows. Pill buttons are the single soft shape in a square
world, so they read as the things you press.

The world was built first on the review workspace (the PR page). The Queue,
Settings, Brief and Wrap up pages use these tokens, this type and these buttons,
but keep their earlier layouts. Their layouts are not part of the world yet (see
Open items).

**Key Characteristics:**

- One saturated surface, the teal feature wall, and everything else is gallery
  white, white frames and ink.
- Numerals at weight 800 are the structure and the navigation.
- Square 2px frames and hairlines; pill buttons.
- Highlight yellow is a thick underline that means "hotspot to check", never a
  fill or a decoration.
- Light and dark both ship; the wall stays the same teal in both.
- Product terms stay as they are: step, hotspot, companion.

## Colors

A restrained gallery palette. A pale warm-grey ground, white frames, near-black
ink, one teal wall, one yellow marker, one vermilion alarm. Values below are the
light theme; the frontmatter is normative. The dark theme follows
`prefers-color-scheme` (no manual toggle) and is listed under Named Rules.

### Primary

- **Feature Wall Teal** (feature-wall): the label panel for the current step,
  the only large saturated area. Also `--primary` inside `.wall`.
- **Deep Wall Teal** (feature-wall-deep): recessed fills on the wall (secondary
  buttons, callouts, tinted areas).
- **Teal Ink** (teal-ink): teal used as text or a mark on the light ground. The
  current route numeral, the done check mark, the progress fill, focus ring,
  caret. In dark it lifts to #6fcdd1.

### Secondary

- **Highlight Yellow** (highlight-yellow): the hotspot underline, the text
  selection tint, medium severity on the wall. Ink (on-highlight) sits on it.
- **Vermilion** (vermilion) and **Vermilion Ink** (vermilion-ink): the name of a
  hotspot or an alarm. Use vermilion-ink for text (it passes contrast on white);
  plain vermilion is the brighter mark.

### Neutral

- **Gallery White** (gallery-white): the page ground and top-bar ground.
- **Gallery Recess** (gallery-recess): recessed pages, hovered ghost buttons,
  callouts, muted fills. Also the ground behind the non-workspace pages.
- **Frame White** (frame-white): diff frames, the route strip, top bar,
  companion, popovers.
- **Plinth Grey** (plinth-grey): hover on secondary fills.
- **Hairline** (hairline) and **Soft Hairline** (hairline-soft): form-control
  borders and ordinary dividers.
- **Ink** (ink), **Muted Ink** (ink-muted), **Faint Ink** (ink-faint): text,
  three steps. Faint is for not-yet-visited route numerals.
- **On Wall** (on-wall), **On Wall Muted** (on-wall-muted), **On Wall Line**
  (on-wall-line): text and lines on the teal.

### Status inks and tints

Mint (add lines, success), coral (removed lines, danger), amber (medium
severity), blue (low severity), pink and violet (extra categories) each come as
an `*-ink` for text and a `*-tint` for a fill. Diff additions use mint tint with
mint ink; removals use coral tint with coral ink; severity high, medium and low
map to coral, amber and blue inks.

### Named Rules

**The Wall Scope Rule.** Anything placed on the teal wall gets the `.wall` class
and nothing else. `.wall` re-points the surface, line, text, ink, tint, primary,
secondary, muted, accent, border, ring and severity tokens, so buttons, text and
hotspot lists read correctly with no per-component overrides. Never hard-code
on-wall colours in a component.

**The One Wall Rule.** One teal wall is on screen at a time: the label for the
current step. Do not use the teal as a general brand fill, a header, or a card
background.

**The Highlighter Rule.** Yellow only underlines. It marks a thing still to
check (hotspot numerals, the Hotspots heading, open-hotspot stop numbers). On
the wall the underline becomes a 0.2em bottom border so it survives the label's
colour re-pointing. Once checked, the underline goes.

**The Highlighter Depth Rule.** The yellow underline is 0.3em deep in light and
0.14em in dark (`--highlight-depth`), so light numerals stay readable over it.

**The Wrap Rule.** Code in a frame wraps at the frame's edge
(`whitespace-pre-wrap`, `wrap-anywhere`), so no line is cut off and no frame
scrolls sideways. Line numbers and the change mark stay in fixed columns at the
left. Tabs are 4 wide, 2 on phones.

**The Compact Wall Rule.** Below the side-by-side breakpoint (`@6xl/centre`,
72rem of centre width) the wall stacks above the stops as a short band: title,
summary, Hotspots and the two actions in one row. The facts, Files and notes are
hidden there. From 48rem the band is two columns.

**The Dark Wall Rule.** In dark, the wall keeps its teal (#0f5e63 and #0b4a4e);
grounds go to #141615, #0e100f and frames to #1b1e1d; ink goes to #eceeea, muted
#a9afab, faint #8d9490; lines #4a514e and #2f3533. Teal ink lifts to #6fcdd1 and
vermilion ink to #ff8f6b. Do not invert the wall.

## Typography

**Display Font:** Hanken Grotesk (with system-ui, sans-serif) **Body Font:**
Hanken Grotesk (same) **Label/Mono Font:** JetBrains Mono (with ui-monospace,
monospace), for code, PR keys and paths

**Character:** One grotesque in two registers. Weight 800 at large sizes for
numerals and titles, so they read like painted room numbers; 400 to 600 for
everything you actually read. Mono is code and identifiers only. Both load
through `next/font/google` (latin subset) as CSS variables.

### Hierarchy

- **Route numeral, current** (800, 2.25rem, 3.25rem line, -0.03em; at 64rem and
  up 4.75rem / 5.75rem): the room you are in, in Teal Ink, in the route strip.
- **Route numeral** (800, 1.25rem, 2.75rem line; 1.75rem at 64rem and up): other
  stops on the strip. Ink once done or with open hotspots, faint if not yet
  visited.
- **Stop numeral** (800, 1.5rem, 1.15; at a 48rem stops container 2.5rem, 1):
  the number hung beside each change ("2.1"). The active stop is filled ink with
  gallery-white text.
- **Wall title** (800, 2rem, 1.15; at a 72rem centre container 2.75rem, 1.05;
  -0.02em): the step title on the wall.
- **Title** (800, 2rem, 1.15, -0.02em): page titles elsewhere.
- **Heading** (600, 1rem, 1.5): section heads, wall sections (Files, Your
  notes), top-bar PR title.
- **Body** (400, 0.9375rem, 1.5): default text. The wall summary uses `text-lg`
  with a prose measure (`max-w-prose`).
- **Label** (0.8125rem, 1.5): button text on small sizes, counts, keyboard
  hints.
- **Caption** (600, 0.8125rem, 1.25rem, muted ink): short notes next to a
  numeral, such as "2 hotspots". Colour comes with the utility.
- **Code** (0.875rem, 1.75; JetBrains Mono; tab size 2 or 4): diff lines. Inline
  code is 0.92em.

### Named Rules

**The Numerals Are Furniture Rule.** Numerals are always weight 800, tabular and
lining (`tnum lnum`), and sized by the numeral utilities. Never set a numeral in
regular weight or in a body size.

**The No-Kicker Rule.** There is no small label above a heading. Context goes in
the wall label's facts list (Place: Step 2 of 4; Kind: core, 19 lines) beneath
the title and summary.

**The Size-Utility Naming Rule.** The class-merge helper `cn` treats any custom
`text-*` utility as a colour, so a custom font-size utility named `text-…`
silently removes a text colour class next to it. Size utilities in this world do
not start with `text-`: `numeral-route`, `numeral-route-current`,
`numeral-stop`, `title-wall`. Name any new one the same way.

## Layout

The workspace is one top bar over three regions: a route strip, the centre, and
the companion. Desktop grid is `auto minmax(0,1fr) auto` (grid-cols-workspace).
The companion is closed until called.

- **Top bar:** minimum 52px (min-h-13), Frame White, soft hairline below. Left:
  back to Queue, PR key in mono, PR title (truncates). Right: progress bar with
  "N of M read · ~X min left", Pause (outline), GitHub (ghost), More (ghost
  icon), Next step (primary, top right). On a phone it wraps to two rows and the
  progress bar hides.
- **Route strip:** 3.5rem wide on phones, 7.5rem (route-strip token) from 64rem.
  Numerals B, 1 to N, W stacked, each at least 44px tall. Done steps carry a
  Teal Ink check mark at the numeral's top right (not a strike-through). Hotspot
  steps carry the yellow underline. The otter and "⌘K jumps anywhere" sit at the
  bottom.
- **Centre** is a container (`@container/centre`). At 72rem and up
  (`@6xl/centre`), when a step is on screen, it splits into the wall label
  (23.5rem, `grid-cols-wall`) and a scrolling stops column; the wall label
  scrolls on its own. Below that the wall label sits on top of the stops as a
  full-width teal band; between 48rem and 72rem its two halves go side by side
  in two columns, and Files, Your notes and the facts list hide under 72rem.
- **Stops** are a container (`@container/stops`). Each change is a row of a
  number column (5.5rem, `grid-cols-stop`) and a frame. Below a 48rem stops
  container the number sits above the frame. Stops column max width is 64rem
  (`max-w-5xl`) with a wall and 48rem (`max-w-3xl`) without. Gap between stops
  is 2.5rem.
- **Companion:** 3 tabs (Ask, Notes, Context). On desktop a resizable right
  column; below 64rem it is an overlay from the right (full height, over a 50%
  black scrim) with a "Close the companion" button.
- **Wall label contents, in order:** step title, summary (a model summary when
  present, flagged "Model's guess."), facts list, Files, Hotspots, Your notes,
  then actions pinned to the bottom. Padding is 1.25rem on phones, 2rem from
  40rem, 2.25rem at 72rem and up.
- **Spacing:** a 4px scale (4, 8, 12, 16, 24, 32, 48, 64, 96 as `s-1` to `s-9`).
  Wall label sections use 1.75rem gaps.
- **Touch:** on coarse pointers buttons, inputs, textareas and selects grow to
  44px minimum.
- **Not yet rebuilt:** the Queue, Settings, Brief and Wrap up pages still use
  `.page-shell` and `.page-band` (max 1200px, or 720px narrow) and the app bar
  (56px). They use the new tokens, type and buttons, but their layouts are
  earlier ones and are not part of the Gallery Route.

## Elevation & Depth

Flat. Depth is carried by colour fields (wall, ground, frame) and hairlines, not
shadows. Frames have no shadow.

One shadow exists, `--lift` (`0 0 0 1px` hairline plus
`0 6px 20px -6px rgb(18 18 18 / 0.18)`; in dark
`0 10px 28px -8px rgb(0 0 0 / 0.7)`), used only for things that float above the
page: the phone companion overlay, popovers.

### Named Rules

**The Flat Frame Rule.** A frame, label or button at rest has no shadow. Shadow
is for overlays only.

## Shapes

Square and exact, with one exception. Frames, the wall label, inputs, and diff
blocks have 2px corners (4px for large containers); `--radius` is 0.125rem.
Dividers are 1px hairlines. The active diff frame is marked by an ink border,
inactive frames by a soft hairline. The file header under a stop has a 1px ink
bottom rule.

Buttons are pills (999px). That is the single soft shape in the world, and it
means "press me".

## Components

### Buttons

- **Shape:** full pill (999px). Sizes: default 40px high with 16px side padding,
  xs 28px, sm 32px, lg 48px; icon variants are square at those heights. Text
  0.875rem at weight 600 (label size on xs and sm).
- **Primary (`default`):** ink fill, white text; hover at 90% opacity. One
  primary per screen: Next step.
- **Outline:** ink border, white fill, ink text; hover Gallery Recess. Pause and
  "Ask, Notes, Context" on the wall.
- **Soft:** hairline border, white fill; hover darkens the border to ink.
- **Secondary:** recess fill; hover plinth grey.
- **Ghost:** muted ink, no fill; hover recess fill and ink text. Back, GitHub,
  More, Previous, Show whole PR.
- **Destructive:** vermilion ink on a 10% vermilion fill.
- **Link:** ink text with underline on hover.
- **States:** focus shows a 2px ring with 2px offset in the ring colour (teal
  ink, ink-white on the wall); press scales to 0.98; disabled 50%; transitions
  use `ease-calm` (180ms).
- On the wall the primary re-points to On Wall fill with teal text, because
  `.wall` swaps `--primary`.
- The variant named `neon` is an alias of the default and is a leftover name
  (see Open items).

### Route strip

The numerals are the buttons. Current is large and Teal Ink; done ones are ink
with a check mark; ones with open hotspots are ink with the yellow underline;
unvisited ones are faint. Each has a tooltip with the full step name, hotspot
count and done state, and a spoken label.

### Wall label

The teal panel (`.wall`) with the step title, summary, facts (a two-column list:
muted term, semibold value), Files (path labels, 32px rows), Hotspots (heading
with the yellow underline), notes, and two buttons at the bottom (ghost "Show
whole PR", outline companion toggle). It is the only place the teal appears at
scale.

### Stops and frames

A stop is a numbered row: the number (Stop numeral, active = ink fill) with a
caption ("2 hotspots" in vermilion ink) and a frame. The frame is Frame White
with a hairline border, no shadow, code in JetBrains Mono, a muted hunk header,
and rows for diff lines in mint and coral tints. The frame border turns to ink
when its stop is active.

### Top bar and progress

See Layout. The progress bar is a thin pill filled with Teal Ink; its label is
muted text.

## Do's and Don'ts

### Do:

- **Do** put anything that sits on the teal inside a `.wall` scope so the tokens
  re-point.
- **Do** mark open hotspots with the yellow underline and name them in vermilion
  ink; remove both when checked.
- **Do** use the numeral utilities for numbers that structure the page, and keep
  them 800, tabular, lining.
- **Do** show done steps with a check mark in Teal Ink beside the numeral.
- **Do** keep the wall label 23.5rem wide on wide screens and the wall title at
  2.75rem (2rem below).
- **Do** keep frames square (2px), flat and hairlined; buttons pill-shaped.
- **Do** keep product words: step, hotspot, companion.
- **Do** honour reduced motion (the stylesheet turns all transitions and
  animations off) and the 44px touch target.
- **Do** name new custom font-size utilities without a `text-` prefix.

### Don't:

- **Don't** put a kicker or eyebrow above a heading; put the context in the
  facts list.
- **Don't** strike through done steps.
- **Don't** use shadows on frames, labels or buttons at rest.
- **Don't** use yellow as a fill, a background, or a decoration.
- **Don't** make a second teal surface on screen, or use teal as a general brand
  colour.
- **Don't** hard-code on-wall colours in a component; use the re-pointed tokens.
- **Don't** invert the wall in dark.
- **Don't** treat the Queue, Settings, Brief or Wrap up layouts as part of this
  world; they have not been rebuilt in it.
- **Don't** import Neon Pond tokens or components into review-queue (the sibling
  app Tally still uses them and is out of scope).

## Open items

Carried by the build, not rules to inherit:

- The otter mascot is still an emoji glyph (`src/components/neon/otter`, shown
  in the route strip). A glyph used as a mascot should become a drawn mark.
- A folder (`src/components/neon`, with `NeonShell`) and a button variant
  (`neon`) are still named after the old look.
- The Queue, Settings, Brief and Wrap up pages use the new tokens, type and
  buttons but keep their earlier layouts. They have not been rebuilt in the
  Gallery Route.
- On a phone, a step with several hotspots fills the first screen with its wall
  label, so no code shows until the reader scrolls. The finish review left this
  open. Under the Size-Utility Naming Rule `caption-text` is exactly the sort of
  name that `cn` may read as a colour. Check that the caption size survives; if
  not, rename it.

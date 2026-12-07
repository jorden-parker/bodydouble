---
version: 1
slug: "src-app-pr-owner-repo-number-page-tsx"
primary_target: "src/app/pr/[owner]/[repo]/[number]/page.tsx"
related_targets: ["src/components/review/review-workspace.tsx"]
---

# Review workspace

Scope: the PR page (`/pr/[owner]/[repo]/[number]`): Brief, each step, Wrap up, and the companion. Visitor mode: Operate.

Audience and job: a developer with ADHD reading one PR, step by step, across interruptions. Task: read the current step, check its hotspots, move on, and stop safely at any point.

Confirmed by the owner on 2026-12-04:

- This screen proves the redesign first; the Queue and Settings follow in the same world.
- Depth: look, layout and flow are all open. Features, keys and product terms stay unless agreed.
- Four failures to fix: too much at once, no identity, tiring to read for long, place and progress unclear.
- Keep the otter. Split from Tally: `packages/neon-pond` and `apps/tally` stay untouched.
- The approved composition is `.impeccable/mocks/decision/model-pick.html`.

Product terms stay as PRODUCT.md lists them: step, hotspot, Brief, Wrap up, Ask, Notes, Context. The sketch's "room", "highlight" and "guide" are not adopted as names.

## Direction contract

THESIS: A review is a walk through rooms. One step holds the screen, introduced by one wall label, and its changes hang as numbered stops. It refuses the category arrangement of a file tree, an endless diff and side panels that never close.

OWN-WORLD: A feature wall of deep teal (#0F5E63) owns the label panel. Gallery white (#F2F2EF) ground, white hairline frames with square corners and no shadows, ink black text. Highlight yellow (#F2C230) is a thick underline that marks hotspots; vermilion (#E4572E) names them. Hanken Grotesk, weight 800 for numerals and titles at display scale; JetBrains Mono for code. Buttons are ink-outlined pills.

STORY: The reader sees which step this is and why it matters, reads each stop with its one-line label, checks the hotspot, and presses Next step. Ask, Notes and Context open only when called.

FIRST VIEWPORT: A 52px top bar holds the PR title, Pause and the primary action, Next step, at top right. A 120px route strip lists B, 1 to 6, W as numerals, the current one 76px tall in teal, done ones with a check mark, hotspot steps underlined yellow. A 376px teal wall label holds a 44px title, the summary, a facts list that carries "Step 2 of 6", the files, the hotspots and the companion button. The remaining width hangs the stops: a 40px numeral (2.1) beside each framed hunk and its label. A foot line names the next step.

FORM: Gallery Route, exhibition wayfinding and wall labels. First of seven on the ordered list, taken by the owner over the assigned fifth. seed:37b3b5f4e81b3d23. Signature interaction: the stop numerals are the navigation, so `j`/`k` and the route strip move stop to stop and step to step, and the current numeral fills. Motion grammar: a step change swaps the wall label and stops in one 200ms pass; nothing else moves, and reduced motion removes it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Built, 2026-12-04

- The companion starts closed at every width and opens on request.
- The dark theme keeps the teal wall on a near-black ground.
- No kicker sits above the wall title; the craft floor bans it.

## Unresolved

- Finish review ended on "fix" with one item open: on a phone, a step with several hotspots shows no code in the first screen.
- Brief, Wrap up, the Queue and Settings use the new tokens but keep their earlier layouts.
- The otter is still an emoji glyph.
- A test recorded that JetBrains Mono had been removed before; the owner has not confirmed bringing it back.

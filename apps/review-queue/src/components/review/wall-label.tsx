"use client";

import { Check, MessagesSquare, PanelRightClose, Rows3, SquareStack } from "lucide-react";
import type { ReactNode } from "react";
import { HintButton } from "@/components/common/hint-button";
import { InlineMarkdown } from "@/components/common/markdown-text";
import { PathLabel } from "@/components/common/path-label";
import { plural } from "@/lib/plural";
import type { ReviewPayload } from "@/lib/review/prepare";
import type { Session } from "@/lib/session/store";
import type { Note, Step } from "@/lib/types";
import { hotspotsInStep } from "./display-hotspots";
import { HotspotList } from "./hotspot-list";
import { StepExplanation } from "./step-explanation";
import { stepReasons } from "./step-order";
import type { OrientationState } from "./use-review";
import type { Workspace } from "./use-workspace";

type WallLabelProps = {
  review: ReviewPayload;
  session: Session;
  workspace: Workspace;
  orientation: OrientationState;
};

type StepPartProps = { step: Step; session: Session; workspace: Workspace };

function notesInStep(notes: Note[], step: Step): Note[] {
  const paths = new Set(step.files.map((file) => file.path));
  return notes.filter((note) => note.path !== null && paths.has(note.path));
}

function WallSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 @max-6xl/centre:hidden">
      <h3 className="text-sm font-semibold text-fg-muted">{title}</h3>
      {children}
    </div>
  );
}

function StepFacts({ review, session, workspace }: Omit<WallLabelProps, "orientation">) {
  const step = workspace.currentStep;
  if (!step) return null;
  const isDone = session.doneSteps.includes(step.id);
  return (
    <dl className="grid grid-cols-keys gap-x-5 gap-y-1.5 tabular-nums @max-6xl/centre:hidden">
      <dt className="text-fg-muted">Place</dt>
      <dd className="font-semibold">
        Step&nbsp;{workspace.currentIndex + 1}&nbsp;of&nbsp;{review.steps.length}
      </dd>
      <dt className="text-fg-muted">Kind</dt>
      <dd className="font-semibold">
        {step.role}, {plural(step.changedLines, "line")}
      </dd>
      {isDone && (
        <>
          <dt className="text-fg-muted">Status</dt>
          <dd className="flex items-center gap-1.5 font-semibold">
            <Check aria-hidden className="size-4" /> Done
          </dd>
        </>
      )}
    </dl>
  );
}

function StepFiles({ step, workspace }: Omit<StepPartProps, "session">) {
  return (
    <WallSection title="Files">
      <ul aria-label="Files in this step" className="flex flex-col gap-0.5">
        {step.files.map((file) => (
          <li key={file.path}>
            <button
              type="button"
              onClick={() =>
                workspace.goTo({
                  path: file.path,
                  line: workspace.files.get(file.path)?.hunks[0]?.newStart ?? 1,
                })
              }
              className="-mx-1.5 flex min-h-8 w-full min-w-0 items-center rounded-sm px-1.5 text-left transition-colors duration-calm hover:bg-surface-2"
            >
              <PathLabel path={file.path} />
            </button>
          </li>
        ))}
      </ul>
    </WallSection>
  );
}

function StepHotspots({ step, session, workspace }: StepPartProps) {
  const hotspots = hotspotsInStep(workspace.hotspots, step);
  return (
    <section
      id="path-hotspots"
      tabIndex={-1}
      aria-label="Hotspots in this step"
      className="flex flex-col gap-2 focus-visible:outline-none"
    >
      <h3 className="self-start px-0.5 text-sm font-semibold underline-highlight">Hotspots</h3>
      {hotspots.length === 0 ? (
        <p className="text-fg-muted">Nothing unusual spotted here.</p>
      ) : (
        <HotspotList
          hotspots={hotspots}
          checked={session.checkedHotspots}
          onOpen={(hotspot) => workspace.goTo({ path: hotspot.path, line: hotspot.line })}
          onToggleChecked={workspace.toggleHotspot}
        />
      )}
    </section>
  );
}

function StepNotes({ step, session, workspace }: StepPartProps) {
  const notes = notesInStep(session.notes, step);
  if (notes.length === 0) return null;
  return (
    <WallSection title="Your notes">
      <ul aria-label="Notes in this step" className="flex flex-col gap-1">
        {notes.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              onClick={() => note.path && workspace.goTo({ path: note.path, line: note.line ?? 1 })}
              className="line-clamp-2 w-full text-left text-fg-muted transition-colors duration-calm hover:text-fg"
            >
              {note.body}
            </button>
          </li>
        ))}
      </ul>
    </WallSection>
  );
}

function WallActions({ workspace }: Pick<WallLabelProps, "workspace">) {
  const isCompanionOpen = workspace.regionOpen.right;
  return (
    <div className="mt-auto flex flex-col gap-2 pt-2 @max-6xl/centre:flex-row @max-6xl/centre:flex-wrap @max-6xl/centre:pt-0">
      <HintButton
        variant="ghost"
        className="justify-start"
        hint={workspace.showAll ? "Back to one step at a time" : "Show whole PR"}
        shortcut="a"
        onClick={() => workspace.setShowAll(!workspace.showAll)}
      >
        {workspace.showAll ? <Rows3 /> : <SquareStack />}
        {workspace.showAll ? "One step at a time" : "Show whole PR"}
      </HintButton>
      <HintButton
        variant="outline"
        className="justify-start"
        hint={isCompanionOpen ? "Hide the companion" : "Open the companion"}
        shortcut="]"
        onClick={() => workspace.toggleSide("right")}
      >
        {isCompanionOpen ? <PanelRightClose /> : <MessagesSquare />}
        {isCompanionOpen ? "Hide the companion" : "Ask, Notes, Context"}
      </HintButton>
    </div>
  );
}

export function WallLabel({ review, session, workspace, orientation }: WallLabelProps) {
  const step = workspace.currentStep;
  if (!step) return null;
  const modelReason = stepReasons(orientation)[step.id];
  return (
    <aside
      aria-labelledby="step-heading"
      className="wall flex min-w-0 flex-col gap-5 px-5 py-5 sm:gap-7 sm:px-8 sm:py-7 @3xl/centre:@max-6xl/centre:grid @3xl/centre:@max-6xl/centre:grid-cols-2 @3xl/centre:@max-6xl/centre:gap-x-12 @6xl/centre:min-h-0 @6xl/centre:overflow-y-auto @6xl/centre:px-9 @6xl/centre:py-11"
    >
      <div className="flex flex-col gap-4">
        <h2 id="step-heading" className="title-wall text-balance wrap-anywhere">
          {step.title}
        </h2>
        <p className="max-w-prose text-base text-pretty sm:text-lg">
          {modelReason ? (
            <>
              <InlineMarkdown text={modelReason} />{" "}
              <span className="text-fg-muted">Model&apos;s guess.</span>
            </>
          ) : (
            step.reason
          )}
        </p>
        {workspace.aiEnabled && (
          <StepExplanation
            key={step.id}
            pullRequest={review.pr.ref}
            headSha={review.headSha}
            stepId={step.id}
            onAskMore={(check, text) =>
              workspace.startAsk(
                { kind: "check", stepId: step.id, check, path: step.files[0].path },
                "explain",
                `Tell me more: ${text}`,
              )
            }
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-7">
        <StepFacts review={review} session={session} workspace={workspace} />
        <StepFiles step={step} workspace={workspace} />
        <StepHotspots step={step} session={session} workspace={workspace} />
        <StepNotes step={step} session={session} workspace={workspace} />
        <WallActions workspace={workspace} />
      </div>
    </aside>
  );
}

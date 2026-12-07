"use client";

import {
  ArrowLeft,
  ArrowRight,
  Coffee,
  CircleHelp,
  Ellipsis,
  ExternalLink,
  Keyboard,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Send,
} from "lucide-react";
import Link from "next/link";
import { HintButton } from "@/components/common/hint-button";
import { InlineMarkdown } from "@/components/common/markdown-text";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { prKey } from "@/lib/pr-ref";
import type { ReviewPayload } from "@/lib/review/prepare";
import type { Session } from "@/lib/session/store";
import { FocusTimer } from "./focus-timer";
import { LinkedIssueChip } from "./linked-issue-chip";
import { minutesLeft, stepsDone } from "./progress";
import type { Workspace } from "./use-workspace";

type WorkspaceTopBarProps = {
  review: ReviewPayload;
  session: Session;
  workspace: Workspace;
};

function progressLabel(review: ReviewPayload, session: Session, workspace: Workspace): string {
  const total = review.steps.length;
  if (workspace.page === "wrap") return "Wrap up";
  const minutes = minutesLeft(review, session.doneSteps);
  const done = stepsDone(review, session.doneSteps);
  const estimate = minutes > 0 ? ` · ~${minutes} min left` : "";
  return `${done} of ${total} read${estimate}`;
}

function formatShortProgress(
  review: ReviewPayload,
  session: Session,
  workspace: Workspace,
): string {
  if (workspace.page === "wrap") return "Wrap up";
  return `${stepsDone(review, session.doneSteps)} of ${review.steps.length} read`;
}

function ProgressIndicator({ review, session, workspace }: WorkspaceTopBarProps) {
  const total = review.steps.length;
  const percent = total ? Math.round((stepsDone(review, session.doneSteps) / total) * 100) : 0;
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm tabular-nums max-sm:flex-1">
      <Progress
        aria-label="Steps read"
        value={percent}
        className="hidden w-28 shrink-0 sm:block"
        indicatorClassName="bg-accent-ink"
      />
      <span className="truncate text-muted-foreground max-sm:hidden">
        {progressLabel(review, session, workspace)}
      </span>
      <span aria-hidden className="whitespace-nowrap text-muted-foreground sm:hidden">
        {formatShortProgress(review, session, workspace)}
      </span>
    </div>
  );
}

function TopBarMenu({
  workspace,
  pullRequestUrl,
}: Pick<WorkspaceTopBarProps, "workspace"> & { pullRequestUrl: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="More actions">
          <Ellipsis />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-64 flex-col gap-0.5 p-1">
        <div className="px-1 py-1">
          <LinkedIssueChip issues={workspace.linkedIssues.issues} />
        </div>
        <div className="px-1 py-1">
          <FocusTimer onFinished={() => workspace.setBreakDue(true)} />
        </div>
        <Button
          variant="ghost"
          className="justify-start"
          onClick={() => workspace.toggleSide("left")}
        >
          <PanelLeft /> {workspace.regionOpen.left ? "Hide the path" : "Show the path"}
        </Button>
        <Button
          variant="ghost"
          className="justify-start"
          onClick={() => workspace.toggleSide("right")}
        >
          <PanelRight /> {workspace.regionOpen.right ? "Hide the companion" : "Show the companion"}
        </Button>
        <Button variant="ghost" className="justify-start sm:hidden" asChild>
          <a href={pullRequestUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden /> Open on GitHub
          </a>
        </Button>
        <Button variant="ghost" className="justify-start" onClick={workspace.goToWrap}>
          <Send /> Wrap up
        </Button>
        <Button
          variant="ghost"
          className="justify-start"
          onClick={() => workspace.setDialog("start-over")}
        >
          <RotateCcw /> Start over
        </Button>
        <Button
          variant="ghost"
          className="justify-start"
          onClick={() => workspace.setDialog("help")}
        >
          <CircleHelp /> Keyboard shortcuts <Kbd className="ml-auto">?</Kbd>
        </Button>
        <Button variant="ghost" className="justify-start" onClick={workspace.openPalette}>
          <Keyboard /> Command palette <Kbd className="ml-auto">⌘K</Kbd>
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function NextStepButton({ review, workspace }: Omit<WorkspaceTopBarProps, "session">) {
  const step = workspace.currentStep;
  if (workspace.page !== "step" || !step) return null;
  const isLast = workspace.currentIndex >= review.steps.length - 1;
  if (isLast) {
    const finishStep = () => {
      workspace.setStepDone(step.id, true);
      workspace.goToWrap();
    };
    return (
      <HintButton hint="Mark done and write the review" onClick={finishStep}>
        Finish, wrap up <ArrowRight aria-hidden />
      </HintButton>
    );
  }
  return (
    <HintButton hint="Mark done and go on" shortcut="x" onClick={workspace.doneAndNext}>
      Next step <ArrowRight aria-hidden />
    </HintButton>
  );
}

export function WorkspaceTopBar({ review, session, workspace }: WorkspaceTopBarProps) {
  return (
    <header className="flex min-h-13 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-soft bg-surface px-3 py-2 sm:px-5">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-x-2 sm:gap-x-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/" aria-label="Back to queue">
            <ArrowLeft /> <span className="hidden sm:inline">Queue</span>
          </Link>
        </Button>
        <p className="hidden whitespace-nowrap font-mono text-sm text-muted-foreground sm:block">
          {prKey(review.pr.ref)}
        </p>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">
          <InlineMarkdown text={review.pr.title} />
        </h1>
      </div>
      <div className="flex min-w-0 items-center gap-x-2 max-sm:w-full sm:gap-x-3">
        <ProgressIndicator review={review} session={session} workspace={workspace} />
        <HintButton
          variant="outline"
          size="sm"
          hint="Pause with a note"
          shortcut="."
          onClick={() => workspace.setDialog("pause")}
        >
          <Coffee />
          <span className="hidden sm:inline">Pause</span>
          <span className="sr-only sm:hidden">Pause</span>
        </HintButton>
        <HintButton
          variant="ghost"
          size="sm"
          hint="Open on GitHub"
          aria-label={`Open ${prKey(review.pr.ref)} on GitHub`}
          className="max-sm:hidden"
          asChild
        >
          <a href={review.pr.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </HintButton>
        <TopBarMenu workspace={workspace} pullRequestUrl={review.pr.url} />
        <NextStepButton review={review} workspace={workspace} />
      </div>
    </header>
  );
}

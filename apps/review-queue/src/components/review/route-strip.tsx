"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { Otter } from "@/components/neon/otter";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { plural } from "@/lib/plural";
import type { ReviewPayload } from "@/lib/review/prepare";
import type { Session } from "@/lib/session/store";
import type { Step } from "@/lib/types";
import { hotspotsInStep } from "./display-hotspots";
import type { Workspace } from "./use-workspace";

type RouteStripProps = {
  review: ReviewPayload;
  session: Session;
  workspace: Workspace;
};

type RouteStopProps = {
  numeral: string;
  label: string;
  hint: string;
  current: "step" | "page" | undefined;
  isDone: boolean;
  hasOpenHotspots: boolean;
  onOpen: () => void;
};

function RouteStop({
  numeral,
  label,
  hint,
  current,
  isDone,
  hasOpenHotspots,
  onOpen,
}: RouteStopProps) {
  const isCurrent = current !== undefined;
  return (
    <li className="flex justify-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-current={current}
            onClick={onOpen}
            className={cn(
              "flex min-h-11 w-full items-center justify-center transition-colors duration-calm hover:text-fg",
              isCurrent ? "numeral-route-current text-accent-ink" : "numeral-route",
              !isCurrent && (isDone || hasOpenHotspots ? "text-fg" : "text-fg-faint"),
            )}
          >
            <span
              className={cn(
                "relative inline-block px-1 leading-none",
                hasOpenHotspots && "underline-highlight",
              )}
            >
              {numeral}
              {isDone && (
                <Check
                  aria-hidden
                  strokeWidth={3}
                  className="absolute top-1 left-full size-3.5 text-accent-ink lg:size-4"
                />
              )}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">{hint}</TooltipContent>
      </Tooltip>
    </li>
  );
}

function countOpenHotspots(step: Step, session: Session, workspace: Workspace): number {
  return hotspotsInStep(workspace.hotspots, step).filter(
    (hotspot) => !session.checkedHotspots.includes(hotspot.id),
  ).length;
}

function describeStep(position: number, step: Step, isDone: boolean, openHotspots: number): string {
  const parts = [`Step ${position}: ${step.title}`];
  if (isDone) parts.push("done");
  if (openHotspots > 0) parts.push(`${plural(openHotspots, "hotspot")} to check`);
  return parts.join(", ");
}

function StepStops({ review, session, workspace }: RouteStripProps): ReactNode {
  return review.steps.map((step, index) => {
    const isDone = session.doneSteps.includes(step.id);
    const openHotspots = countOpenHotspots(step, session, workspace);
    const isCurrent = workspace.page === "step" && workspace.currentStep?.id === step.id;
    const label = describeStep(index + 1, step, isDone, openHotspots);
    return (
      <RouteStop
        key={step.id}
        numeral={String(index + 1)}
        label={label}
        hint={label}
        current={isCurrent ? "step" : undefined}
        isDone={isDone}
        hasOpenHotspots={openHotspots > 0}
        onOpen={() => workspace.selectStep(step.id)}
      />
    );
  });
}

export function RouteStrip({ review, session, workspace }: RouteStripProps) {
  return (
    <nav
      aria-label="Review path"
      className="flex min-h-0 flex-1 flex-col items-stretch gap-3 overflow-y-auto py-4 lg:py-5"
    >
      <ol className="flex flex-col gap-0.5">
        <RouteStop
          numeral="B"
          label="Brief"
          hint="Brief: what this pull request is for"
          current={workspace.page === "brief" ? "page" : undefined}
          isDone={false}
          hasOpenHotspots={false}
          onOpen={workspace.goToBrief}
        />
        <StepStops review={review} session={session} workspace={workspace} />
        <RouteStop
          numeral="W"
          label="Wrap up"
          hint="Wrap up: write and post the review"
          current={workspace.page === "wrap" ? "page" : undefined}
          isDone={false}
          hasOpenHotspots={false}
          onOpen={workspace.goToWrap}
        />
      </ol>
      <p className="mt-auto flex flex-col items-center gap-1 px-1 text-center text-label text-fg-muted">
        <Otter size="small" />
        <span>
          <Kbd>⌘K</Kbd>
          <span className="max-lg:sr-only"> jumps anywhere</span>
        </span>
      </p>
    </nav>
  );
}

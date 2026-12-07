import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { emptySession, reviewPayload } from "@/test/review-fixture";
import { StepBar } from "./step-bar";
import type { Workspace } from "./use-workspace";

function renderBar(stepIndex: number) {
  const review = reviewPayload();
  const workspace = {
    currentStep: review.steps[stepIndex],
    currentIndex: stepIndex,
    hotspots: [],
    moveStep: vi.fn(),
    doneAndNext: vi.fn(),
    setStepDone: vi.fn(),
    goToWrap: vi.fn(),
  };
  render(
    <TooltipProvider>
      <StepBar
        review={review}
        session={emptySession()}
        workspace={workspace as unknown as Workspace}
      />
    </TooltipProvider>,
  );
}

describe("StepBar", () => {
  it("names the step that comes next at the foot of the step", () => {
    renderBar(0);
    expect(screen.getByText("Next: step 2, client.ts")).toBeTruthy();
  });

  it("names Wrap up as what comes after the last step", () => {
    renderBar(2);
    expect(screen.getByText("Next: Wrap up")).toBeTruthy();
  });
});

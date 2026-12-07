import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { emptySession, reviewPayload } from "@/test/review-fixture";
import type { Workspace } from "./use-workspace";
import { WorkspaceTopBar } from "./workspace-top-bar";

type Fixture = { page?: Workspace["page"]; stepIndex?: number };

function renderTopBar(fixture: Fixture = {}) {
  const review = reviewPayload();
  const stepIndex = fixture.stepIndex ?? 0;
  const workspace = {
    page: fixture.page ?? "step",
    currentStep: review.steps[stepIndex],
    currentIndex: stepIndex,
    regionOpen: { left: true, right: false },
    linkedIssues: { issues: [] },
    doneAndNext: vi.fn(),
    setStepDone: vi.fn(),
    goToWrap: vi.fn(),
    setDialog: vi.fn(),
    toggleSide: vi.fn(),
    openPalette: vi.fn(),
    setBreakDue: vi.fn(),
  };
  render(
    <TooltipProvider>
      <WorkspaceTopBar
        review={review}
        session={emptySession()}
        workspace={workspace as unknown as Workspace}
      />
    </TooltipProvider>,
  );
  return { review, workspace };
}

describe("WorkspaceTopBar", () => {
  it("offers the next step as the one filled action while a step is open", async () => {
    const { workspace } = renderTopBar();
    await userEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(workspace.doneAndNext).toHaveBeenCalledOnce();
  });

  it("finishes the last step and goes to Wrap up", async () => {
    const { review, workspace } = renderTopBar({ stepIndex: 2 });
    await userEvent.click(screen.getByRole("button", { name: "Finish, wrap up" }));
    expect(workspace.setStepDone).toHaveBeenCalledWith(review.steps[2].id, true);
    expect(workspace.goToWrap).toHaveBeenCalledOnce();
  });

  it("keeps a short count of steps read for narrow screens", () => {
    renderTopBar();
    expect(screen.getByText("0 of 3 read")).toBeTruthy();
  });

  it("offers no next step on the Brief or on Wrap up", () => {
    renderTopBar({ page: "brief" });
    expect(screen.queryByRole("button", { name: "Next step" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Finish, wrap up" })).toBeNull();
  });
});

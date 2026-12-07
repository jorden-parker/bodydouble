import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { emptySession, reviewPayload } from "@/test/review-fixture";
import type { DisplayHotspot } from "./hotspot-list";
import type { OrientationState } from "./use-review";
import type { Workspace } from "./use-workspace";
import { WallLabel } from "./wall-label";

const CLIENT_HOTSPOT: DisplayHotspot = {
  id: "error-handling:src/client.ts:10",
  rule: "todo",
  severity: "medium",
  path: "src/client.ts",
  line: 10,
  title: "Error handling changed",
  why: "A catch block changed.",
};

const NO_ORIENTATION: OrientationState = { status: "loading" };

type Fixture = {
  hotspots?: DisplayHotspot[];
  doneSteps?: string[];
  isCompanionOpen?: boolean;
};

function renderLabel(fixture: Fixture = {}) {
  const review = reviewPayload();
  const session = emptySession({ doneSteps: fixture.doneSteps ?? [] });
  const workspace = {
    currentStep: review.steps[1],
    currentIndex: 1,
    showAll: false,
    aiEnabled: false,
    hotspots: fixture.hotspots ?? [CLIENT_HOTSPOT],
    files: new Map(review.files.map((file) => [file.path, file])),
    regionOpen: { left: true, right: fixture.isCompanionOpen ?? false },
    setShowAll: vi.fn(),
    goTo: vi.fn(),
    toggleHotspot: vi.fn(),
    toggleSide: vi.fn(),
    startAsk: vi.fn(),
  };
  render(
    <TooltipProvider>
      <WallLabel
        review={review}
        session={session}
        workspace={workspace as unknown as Workspace}
        orientation={NO_ORIENTATION}
      />
    </TooltipProvider>,
  );
  return { review, workspace };
}

describe("WallLabel", () => {
  it("names the step as the heading and says where it sits in the path", () => {
    renderLabel();
    expect(screen.getByRole("heading", { level: 2, name: "client.ts" })).toBeTruthy();
    expect(screen.getByText("Step 2 of 3")).toBeTruthy();
    expect(screen.getByText("The main logic.")).toBeTruthy();
  });

  it("lists the files of the step and jumps to the first change of the one pressed", async () => {
    const { workspace } = renderLabel();
    const files = screen.getByRole("list", { name: "Files in this step" });
    await userEvent.click(within(files).getByRole("button", { name: /client\.ts/ }));
    expect(workspace.goTo).toHaveBeenCalledWith({ path: "src/client.ts", line: 10 });
  });

  it("keeps the hotspots of the step where the hotspot shortcut can focus them", () => {
    renderLabel();
    const hotspots = screen.getByRole("region", { name: "Hotspots in this step" });
    expect(hotspots.id).toBe("path-hotspots");
    expect(within(hotspots).getByText("Error handling changed")).toBeTruthy();
  });

  it("says so when the step has no hotspots", () => {
    renderLabel({ hotspots: [] });
    expect(screen.getByText("Nothing unusual spotted here.")).toBeTruthy();
  });

  it("opens the companion on request and offers to hide it once open", async () => {
    const { workspace } = renderLabel();
    await userEvent.click(screen.getByRole("button", { name: /Ask, Notes, Context/ }));
    expect(workspace.toggleSide).toHaveBeenCalledWith("right");
  });

  it("names the companion button for hiding while the companion is open", () => {
    renderLabel({ isCompanionOpen: true });
    expect(screen.getByRole("button", { name: /Hide the companion/ })).toBeTruthy();
  });

  it("shows that a finished step is done", () => {
    renderLabel({ doneSteps: ["core:src/client.ts:0"] });
    expect(screen.getByText("Done")).toBeTruthy();
  });

  it("switches to the whole pull request on request", async () => {
    const { workspace } = renderLabel();
    await userEvent.click(screen.getByRole("button", { name: "Show whole PR" }));
    expect(workspace.setShowAll).toHaveBeenCalledWith(true);
  });
});

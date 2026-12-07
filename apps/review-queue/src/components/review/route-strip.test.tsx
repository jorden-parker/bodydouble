import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { emptySession, reviewPayload } from "@/test/review-fixture";
import type { DisplayHotspot } from "./hotspot-list";
import { RouteStrip } from "./route-strip";
import type { Workspace } from "./use-workspace";

const CLIENT_HOTSPOT: DisplayHotspot = {
  id: "error-handling:src/client.ts:10",
  rule: "todo",
  severity: "medium",
  path: "src/client.ts",
  line: 10,
  title: "Error handling changed",
  why: "A catch block changed.",
};

type Fixture = {
  page?: Workspace["page"];
  doneSteps?: string[];
  checkedHotspots?: string[];
};

function renderStrip(fixture: Fixture = {}) {
  const review = reviewPayload();
  const session = emptySession({
    doneSteps: fixture.doneSteps ?? [],
    checkedHotspots: fixture.checkedHotspots ?? [],
  });
  const workspace = {
    page: fixture.page ?? "step",
    currentStep: review.steps[1],
    hotspots: [CLIENT_HOTSPOT],
    selectStep: vi.fn(),
    goToBrief: vi.fn(),
    goToWrap: vi.fn(),
  };
  render(
    <TooltipProvider>
      <RouteStrip review={review} session={session} workspace={workspace as unknown as Workspace} />
    </TooltipProvider>,
  );
  return { review, workspace, route: screen.getByRole("navigation", { name: "Review path" }) };
}

describe("RouteStrip", () => {
  it("lists the Brief, every step as its number, and Wrap up, in reading order", () => {
    const { route, review } = renderStrip();
    const numerals = within(route)
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(numerals).toEqual(["B", ...review.steps.map((_, index) => String(index + 1)), "W"]);
  });

  it("marks the step being read as the current one", () => {
    const { route } = renderStrip();
    const current = within(route).getByRole("button", { name: /^Step 2: client\.ts/ });
    expect(current.getAttribute("aria-current")).toBe("step");
    expect(within(route).getAllByRole("button", { current: "step" })).toHaveLength(1);
  });

  it("marks the Brief as the current page while it is open", () => {
    const { route } = renderStrip({ page: "brief" });
    expect(within(route).getByRole("button", { name: "Brief" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(within(route).queryByRole("button", { current: "step" })).toBeNull();
  });

  it("says in words which steps are done and which still hold a hotspot", () => {
    const { route } = renderStrip({ doneSteps: ["types:src/types.ts:0"] });
    expect(within(route).getByRole("button", { name: "Step 1: types.ts, done" })).toBeTruthy();
    expect(
      within(route).getByRole("button", { name: "Step 2: client.ts, 1 hotspot to check" }),
    ).toBeTruthy();
  });

  it("stops flagging a step once its hotspots are checked", () => {
    const { route } = renderStrip({ checkedHotspots: [CLIENT_HOTSPOT.id] });
    expect(within(route).getByRole("button", { name: "Step 2: client.ts" })).toBeTruthy();
  });

  it("opens the step, the Brief or Wrap up that is pressed", async () => {
    const { route, review, workspace } = renderStrip();
    await userEvent.click(within(route).getByRole("button", { name: /^Step 1:/ }));
    await userEvent.click(within(route).getByRole("button", { name: "Brief" }));
    await userEvent.click(within(route).getByRole("button", { name: "Wrap up" }));
    expect(workspace.selectStep).toHaveBeenCalledWith(review.steps[0].id);
    expect(workspace.goToBrief).toHaveBeenCalledOnce();
    expect(workspace.goToWrap).toHaveBeenCalledOnce();
  });
});

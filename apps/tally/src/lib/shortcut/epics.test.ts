import { describe, expect, it } from "vitest";
import type { ShortcutGet } from "./client";
import { fetchEpicProgress } from "./epics";
import type { Story, WorkflowStates } from "./stories";

const STATES: WorkflowStates = new Map([
  [400, { name: "Ready", type: "unstarted", position: 1 }],
  [500, { name: "In Progress", type: "started", position: 2 }],
  [501, { name: "Done", type: "done", position: 3 }],
]);

function story(id: number, epicId: number | null, workflowStateId: number): Story {
  return {
    id,
    name: `Story ${id}`,
    app_url: `https://app.shortcut.com/acme/story/${id}`,
    completed_at: null,
    created_at: "2026-10-01T09:00:00Z",
    workflow_state_id: workflowStateId,
    epic_id: epicId,
  };
}

function epic(id: number, name: string, totalStories: number) {
  return {
    id,
    name,
    app_url: `https://app.shortcut.com/acme/epic/${id}`,
    stats: { num_stories_total: totalStories },
  };
}

describe("fetchEpicProgress", () => {
  it("counts my finished and started stories in each epic against its total", async () => {
    const paths: string[] = [];
    const get: ShortcutGet = async <T>(path: string) => {
      paths.push(path);
      return (path.endsWith("/7") ? epic(7, "Billing", 10) : epic(9, "Search", 4)) as T;
    };
    const owned = [
      story(1, 7, 501),
      story(2, 7, 501),
      story(3, 7, 500),
      story(4, 7, 400),
      story(5, 9, 500),
      story(6, null, 501),
    ];

    expect(await fetchEpicProgress(get, owned, STATES)).toEqual([
      {
        id: "7",
        name: "Billing",
        url: "https://app.shortcut.com/acme/epic/7",
        totalStories: 10,
        doneByMe: 2,
        inProgressByMe: 1,
      },
      {
        id: "9",
        name: "Search",
        url: "https://app.shortcut.com/acme/epic/9",
        totalStories: 4,
        doneByMe: 0,
        inProgressByMe: 1,
      },
    ]);
    expect(paths).toEqual(["/api/v3/epics/7", "/api/v3/epics/9"]);
  });

  it("leaves out an epic Shortcut cannot return", async () => {
    const get: ShortcutGet = async <T>(path: string) => {
      if (path.endsWith("/7")) throw new Error("not found");
      return epic(9, "Search", 4) as T;
    };

    const progress = await fetchEpicProgress(get, [story(1, 7, 501), story(2, 9, 501)], STATES);

    expect(progress.map((item) => item.id)).toEqual(["9"]);
  });
});

import { describe, expect, it } from "vitest";
import type { ShortcutGet } from "./client";
import { fetchEpics } from "./epics";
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

function epic(id: number, name: string) {
  return { id, name, app_url: `https://app.shortcut.com/acme/epic/${id}` };
}

function slim(id: number, name: string, workflowStateId: number, archived = false) {
  return { id, name, workflow_state_id: workflowStateId, archived, story_type: "feature" };
}

describe("fetchEpics", () => {
  it("lists every unarchived story in each epic I own stories in, marking mine", async () => {
    const paths: string[] = [];
    const get: ShortcutGet = async <T>(path: string) => {
      paths.push(path);
      if (path === "/api/v3/epics/7") return epic(7, "Billing") as T;
      return [
        slim(1, "[WEB] Invoice page", 501),
        slim(2, "[API] Invoice export", 500),
        slim(3, "[WEB] Old idea", 400, true),
        slim(8, "Someone else's", 404),
      ] as T;
    };

    expect(
      await fetchEpics(get, [story(1, 7, 501), story(2, 7, 500), story(6, null, 501)], STATES),
    ).toEqual([
      {
        id: "7",
        name: "Billing",
        url: "https://app.shortcut.com/acme/epic/7",
        stories: [
          {
            id: "1",
            title: "[WEB] Invoice page",
            stateType: "done",
            isMine: true,
            storyType: "feature",
          },
          {
            id: "2",
            title: "[API] Invoice export",
            stateType: "started",
            isMine: true,
            storyType: "feature",
          },
          {
            id: "8",
            title: "Someone else's",
            stateType: null,
            isMine: false,
            storyType: "feature",
          },
        ],
      },
    ]);
    expect(paths.sort()).toEqual(["/api/v3/epics/7", "/api/v3/epics/7/stories"]);
  });

  it("leaves out an epic Shortcut cannot return", async () => {
    const get: ShortcutGet = async <T>(path: string) => {
      if (path.includes("/7")) throw new Error("not found");
      return (path.endsWith("/stories") ? [] : epic(9, "Search")) as T;
    };

    const epics = await fetchEpics(get, [story(1, 7, 501), story(2, 9, 501)], STATES);

    expect(epics.map((item) => item.id)).toEqual(["9"]);
  });
});

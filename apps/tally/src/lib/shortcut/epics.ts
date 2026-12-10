import type { Epic } from "@/lib/store/epics";
import type { ShortcutGet } from "./client";
import type { Story, WorkflowStates } from "./stories";

type ShortcutEpic = { id: number; name: string; app_url: string };

type EpicStorySlim = {
  id: number;
  name: string;
  workflow_state_id: number;
  archived: boolean;
  story_type?: string;
};

const EPICS_PATH = "/api/v3/epics";

async function fetchEpic(
  get: ShortcutGet,
  epicId: number,
  ownedIds: Set<number>,
  states: WorkflowStates,
): Promise<Epic> {
  const [epic, stories] = await Promise.all([
    get<ShortcutEpic>(`${EPICS_PATH}/${epicId}`),
    get<EpicStorySlim[]>(`${EPICS_PATH}/${epicId}/stories`),
  ]);
  return {
    id: String(epic.id),
    name: epic.name,
    url: epic.app_url,
    stories: stories
      .filter((story) => !story.archived)
      .map((story) => ({
        id: String(story.id),
        title: story.name,
        stateType: states.get(story.workflow_state_id)?.type ?? null,
        isMine: ownedIds.has(story.id),
        storyType: story.story_type ?? null,
      })),
  };
}

export async function fetchEpics(
  get: ShortcutGet,
  owned: Story[],
  states: WorkflowStates,
): Promise<Epic[]> {
  const epicIds = new Set(owned.flatMap((story) => (story.epic_id == null ? [] : [story.epic_id])));
  const ownedIds = new Set(owned.map((story) => story.id));
  const results = await Promise.allSettled(
    [...epicIds].map((epicId) => fetchEpic(get, epicId, ownedIds, states)),
  );
  return results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
}

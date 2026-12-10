import type { EpicProgress } from "@/lib/store/epics";
import type { ShortcutGet } from "./client";
import type { Story, WorkflowStates } from "./stories";

type Epic = {
  id: number;
  name: string;
  app_url: string;
  stats: { num_stories_total: number };
};

const EPICS_PATH = "/api/v3/epics";

function storiesByEpic(owned: Story[]): Map<number, Story[]> {
  const byEpic = new Map<number, Story[]>();
  for (const story of owned) {
    if (story.epic_id == null) continue;
    byEpic.set(story.epic_id, [...(byEpic.get(story.epic_id) ?? []), story]);
  }
  return byEpic;
}

export async function fetchEpicProgress(
  get: ShortcutGet,
  owned: Story[],
  states: WorkflowStates,
): Promise<EpicProgress[]> {
  const byEpic = storiesByEpic(owned);
  const countIn = (stories: Story[], type: string) =>
    stories.filter((story) => states.get(story.workflow_state_id)?.type === type).length;
  const results = await Promise.allSettled(
    [...byEpic.keys()].map((id) => get<Epic>(`${EPICS_PATH}/${id}`)),
  );
  return results.flatMap((result) => {
    if (result.status === "rejected") return [];
    const epic = result.value;
    const mine = byEpic.get(epic.id) ?? [];
    return [
      {
        id: String(epic.id),
        name: epic.name,
        url: epic.app_url,
        totalStories: epic.stats.num_stories_total,
        doneByMe: countIn(mine, "done"),
        inProgressByMe: countIn(mine, "started"),
      },
    ];
  });
}

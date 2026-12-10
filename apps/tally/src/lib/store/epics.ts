import type { DatabaseSync } from "node:sqlite";
import { inTransaction } from "./database";
import type { WorkflowStateType } from "./workflow-state-types";

export type EpicStory = {
  id: string;
  title: string;
  stateType: WorkflowStateType | null;
  isMine: boolean;
  storyType: string | null;
};

export type Epic = {
  id: string;
  name: string;
  url: string;
  stories: EpicStory[];
};

type EpicRow = { id: string; name: string; url: string };

type EpicStoryRow = {
  epic_id: string;
  story_id: string;
  title: string;
  state_type: WorkflowStateType | null;
  is_mine: number;
  story_type: string | null;
};

const ALL_EPICS = `SELECT id, name, url FROM epics ORDER BY name ASC, id ASC`;

const ALL_EPIC_STORIES = `
  SELECT epic_id, story_id, title, state_type, is_mine, story_type
  FROM epic_story_details ORDER BY epic_id, position
`;

export function replaceEpics(db: DatabaseSync, epics: Epic[]): void {
  inTransaction(db, () => {
    db.prepare(`DELETE FROM epics`).run();
    db.prepare(`DELETE FROM epic_story_details`).run();
    const insertEpic = db.prepare(`INSERT INTO epics (id, name, url) VALUES (?, ?, ?)`);
    const insertStory = db.prepare(
      `INSERT INTO epic_story_details
         (epic_id, story_id, position, title, state_type, is_mine, story_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const epic of epics) {
      insertEpic.run(epic.id, epic.name, epic.url);
      epic.stories.forEach((story, position) =>
        insertStory.run(
          epic.id,
          story.id,
          position,
          story.title,
          story.stateType,
          story.isMine ? 1 : 0,
          story.storyType,
        ),
      );
    }
  });
}

export function loadEpics(db: DatabaseSync): Epic[] {
  const stories = db.prepare(ALL_EPIC_STORIES).all() as EpicStoryRow[];
  return (db.prepare(ALL_EPICS).all() as EpicRow[]).map((epic) => ({
    ...epic,
    stories: stories
      .filter((story) => story.epic_id === epic.id)
      .map((story) => ({
        id: story.story_id,
        title: story.title,
        stateType: story.state_type,
        isMine: story.is_mine === 1,
        storyType: story.story_type,
      })),
  }));
}

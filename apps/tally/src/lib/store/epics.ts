import type { DatabaseSync } from "node:sqlite";
import { inTransaction } from "./database";

export type EpicProgress = {
  id: string;
  name: string;
  url: string;
  totalStories: number;
  doneByMe: number;
  inProgressByMe: number;
};

type EpicProgressRow = {
  id: string;
  name: string;
  url: string;
  total_stories: number;
  done_by_me: number;
  in_progress_by_me: number;
};

const INSERT_EPIC = `
  INSERT INTO epic_progress (id, name, url, total_stories, done_by_me, in_progress_by_me)
  VALUES (?, ?, ?, ?, ?, ?)
`;

const ALL_EPICS = `
  SELECT id, name, url, total_stories, done_by_me, in_progress_by_me
  FROM epic_progress
  ORDER BY name ASC, id ASC
`;

export function replaceEpicProgress(db: DatabaseSync, epics: EpicProgress[]): void {
  inTransaction(db, () => {
    db.prepare(`DELETE FROM epic_progress`).run();
    const statement = db.prepare(INSERT_EPIC);
    for (const epic of epics) {
      statement.run(
        epic.id,
        epic.name,
        epic.url,
        epic.totalStories,
        epic.doneByMe,
        epic.inProgressByMe,
      );
    }
  });
}

export function loadEpicProgress(db: DatabaseSync): EpicProgress[] {
  return (db.prepare(ALL_EPICS).all() as EpicProgressRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    totalStories: row.total_stories,
    doneByMe: row.done_by_me,
    inProgressByMe: row.in_progress_by_me,
  }));
}

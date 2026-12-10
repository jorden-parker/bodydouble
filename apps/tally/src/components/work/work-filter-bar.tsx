"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONDITION_FIELDS,
  type ConditionField,
  type ConditionLine,
  type Match,
  type WorkCondition,
  type WorkFilter,
} from "@/lib/metrics/work-filter";
import { WORKFLOW_STATE_TYPES } from "@/lib/store/workflow-state-types";

export const SELECT_CLASS =
  "h-10 max-w-48 min-w-0 rounded-md border border-line bg-background px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none";

const CONNECTOR_CLASS =
  "w-fit rounded-md px-2 py-1 font-mono text-xs font-semibold tracking-wider text-muted-foreground hover:bg-surface-2 hover:text-foreground";

const CONNECTOR_LABELS = { all: "AND", any: "OR" } as const;

const BLANK_CONDITION: WorkCondition = { field: "title", value: "" };

type WorkFilterBarProps = {
  filter: WorkFilter;
  onChange: (filter: WorkFilter) => void;
  epicNames: string[];
  storyTypes: string[];
};

function choicesFor(field: ConditionField, storyTypes: string[]): readonly string[] | null {
  if (field === "storyType") return storyTypes;
  if (field === "state") return WORKFLOW_STATE_TYPES;
  return null;
}

function ValueField({
  label,
  condition,
  choices,
  suggestionsId,
  onChange,
}: {
  label: string;
  condition: WorkCondition;
  choices: readonly string[] | null;
  suggestionsId: string;
  onChange: (value: string) => void;
}) {
  if (choices === null) {
    return (
      <Input
        aria-label={label}
        value={condition.value}
        list={condition.field === "epic" ? suggestionsId : undefined}
        placeholder={condition.field === "epic" ? "Epic name" : "[WEB]"}
        onChange={(event) => onChange(event.target.value)}
        className="w-40 min-w-0 shrink bg-background"
      />
    );
  }
  return (
    <select
      aria-label={label}
      value={condition.value}
      onChange={(event) => onChange(event.target.value)}
      className={SELECT_CLASS}
    >
      <option value="">Choose…</option>
      {choices.map((choice) => (
        <option key={choice} value={choice}>
          {choice}
        </option>
      ))}
    </select>
  );
}

function Connector({
  match,
  title,
  onChange,
}: {
  match: Match;
  title: string;
  onChange: (match: Match) => void;
}) {
  return (
    <button
      type="button"
      className={CONNECTOR_CLASS}
      title={title}
      onClick={() => onChange(match === "all" ? "any" : "all")}
    >
      {CONNECTOR_LABELS[match]}
    </button>
  );
}

function LineEditor({
  line,
  lineNumber,
  storyTypes,
  suggestionsId,
  onChange,
}: {
  line: ConditionLine;
  lineNumber: number;
  storyTypes: string[];
  suggestionsId: string;
  onChange: (line: ConditionLine) => void;
}) {
  const setCondition = (index: number, condition: WorkCondition) =>
    onChange({
      ...line,
      conditions: line.conditions.map((current, at) => (at === index ? condition : current)),
    });
  const namesOnlyEpics = line.conditions.every(({ field }) => field === "epic");
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line-soft p-2">
      {line.conditions.map((condition, index) => {
        const label = `Line ${lineNumber} condition ${index + 1}`;
        return (
          <div key={index} className="flex max-w-full min-w-0 items-center gap-2">
            {index === 0 ? null : (
              <Connector
                match={line.match}
                title="Switch between matching all and any of the conditions on this line"
                onChange={(match) => onChange({ ...line, match })}
              />
            )}
            <div className="flex min-w-0 items-center gap-1">
              <select
                aria-label={`${label} field`}
                value={condition.field}
                onChange={(event) =>
                  setCondition(index, { field: event.target.value as ConditionField, value: "" })
                }
                className={SELECT_CLASS}
              >
                {Object.entries(CONDITION_FIELDS).map(([field, fieldLabel]) => (
                  <option key={field} value={field}>
                    {fieldLabel}
                  </option>
                ))}
              </select>
              <ValueField
                label={`${label} value`}
                condition={condition}
                choices={choicesFor(condition.field, storyTypes)}
                suggestionsId={suggestionsId}
                onChange={(value) => setCondition(index, { ...condition, value })}
              />
              <Button
                variant="ghost"
                size="icon"
                className="w-8 shrink-0"
                aria-label={`Remove ${label.toLowerCase()}`}
                title="Remove this condition"
                onClick={() =>
                  onChange({
                    ...line,
                    conditions: line.conditions.filter((_, at) => at !== index),
                  })
                }
              >
                ×
              </Button>
            </div>
          </div>
        );
      })}
      <Button
        variant="soft"
        size="icon"
        aria-label={`Add condition to line ${lineNumber}`}
        title="Add a condition to this line"
        onClick={() => onChange({ ...line, conditions: [...line.conditions, BLANK_CONDITION] })}
      >
        +
      </Button>
      {namesOnlyEpics ? (
        <p className="basis-full text-sm text-muted-foreground">
          On its own, an epic hides nothing. Add a condition with + to narrow that epic and leave
          the rest of the work as it is.
        </p>
      ) : null}
    </div>
  );
}

export function WorkFilterBar({ filter, onChange, epicNames, storyTypes }: WorkFilterBarProps) {
  const suggestionsId = useId();
  const setLines = (lines: ConditionLine[]) =>
    onChange({ ...filter, lines: lines.filter((line) => line.conditions.length > 0) });
  return (
    <section
      aria-label="Filters"
      className="flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-4 print:hidden"
    >
      <datalist id={suggestionsId}>
        {epicNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {filter.lines.length === 0 ? null : (
        <ol className="flex flex-col gap-1">
          {filter.lines.map((line, index) => (
            <li key={index} className="flex flex-col gap-1">
              {index === 0 ? null : (
                <Connector
                  match={filter.match}
                  title="Switch between matching all and any of the lines"
                  onChange={(match) => onChange({ ...filter, match })}
                />
              )}
              <LineEditor
                line={line}
                lineNumber={index + 1}
                storyTypes={storyTypes}
                suggestionsId={suggestionsId}
                onChange={(changed) =>
                  setLines(filter.lines.map((current, at) => (at === index ? changed : current)))
                }
              />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="soft"
          size="lg"
          className="px-3"
          onClick={() =>
            setLines([...filter.lines, { match: "all", conditions: [BLANK_CONDITION] }])
          }
        >
          {filter.lines.length === 0 ? "Add condition" : "Add line"}
        </Button>
        {filter.lines.length === 0 ? null : (
          <Button variant="ghost" size="lg" className="px-3" onClick={() => setLines([])}>
            Clear
          </Button>
        )}
      </div>
    </section>
  );
}

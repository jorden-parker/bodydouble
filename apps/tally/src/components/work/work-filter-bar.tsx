"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONDITION_FIELDS,
  type ConditionField,
  type WorkCondition,
  type WorkFilter,
} from "@/lib/metrics/work-filter";
import { WORKFLOW_STATE_TYPES } from "@/lib/store/workflow-state-types";

export const SELECT_CLASS =
  "h-10 max-w-48 rounded-md border border-line bg-background px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none";

const CONNECTOR_CLASS =
  "w-fit rounded-md px-2 py-1 font-mono text-xs font-semibold tracking-wider text-muted-foreground hover:bg-surface-2 hover:text-foreground";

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
        className="w-48 bg-background"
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

export function WorkFilterBar({ filter, onChange, epicNames, storyTypes }: WorkFilterBarProps) {
  const suggestionsId = useId();
  const connector = filter.match === "all" ? "AND" : "OR";
  const setCondition = (index: number, condition: WorkCondition) =>
    onChange({
      ...filter,
      conditions: filter.conditions.map((current, at) => (at === index ? condition : current)),
    });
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
      {filter.conditions.length === 0 ? null : (
        <ol className="flex flex-col gap-1">
          {filter.conditions.map((condition, index) => {
            const number = index + 1;
            return (
              <li key={index} className="flex flex-col gap-1">
                {index === 0 ? null : (
                  <button
                    type="button"
                    className={CONNECTOR_CLASS}
                    title="Switch between matching all and any of the conditions"
                    onClick={() =>
                      onChange({ ...filter, match: filter.match === "all" ? "any" : "all" })
                    }
                  >
                    {connector}
                  </button>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Condition ${number} field`}
                    value={condition.field}
                    onChange={(event) =>
                      setCondition(index, {
                        field: event.target.value as ConditionField,
                        value: "",
                      })
                    }
                    className={SELECT_CLASS}
                  >
                    {Object.entries(CONDITION_FIELDS).map(([field, label]) => (
                      <option key={field} value={field}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ValueField
                    label={`Condition ${number} value`}
                    condition={condition}
                    choices={choicesFor(condition.field, storyTypes)}
                    suggestionsId={suggestionsId}
                    onChange={(value) => setCondition(index, { ...condition, value })}
                  />
                  <Button
                    variant="soft"
                    size="lg"
                    className="px-3"
                    aria-label={`Remove condition ${number}`}
                    onClick={() =>
                      onChange({
                        ...filter,
                        conditions: filter.conditions.filter((_, at) => at !== index),
                      })
                    }
                  >
                    ×
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Button
        variant="soft"
        size="lg"
        className="w-fit px-3"
        onClick={() =>
          onChange({ ...filter, conditions: [...filter.conditions, { field: "title", value: "" }] })
        }
      >
        Add condition
      </Button>
    </section>
  );
}

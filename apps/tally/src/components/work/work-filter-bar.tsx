"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONDITION_FIELDS,
  type ConditionField,
  type WorkCondition,
  type WorkFilter,
} from "@/lib/metrics/work-filter";
import type { Epic } from "@/lib/store/epics";
import { WORKFLOW_STATE_TYPES } from "@/lib/store/workflow-state-types";

export const SELECT_CLASS =
  "h-10 max-w-48 rounded-md border border-line bg-background px-3 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none";

type Option = { value: string; label: string };

type WorkFilterBarProps = {
  filter: WorkFilter;
  onChange: (filter: WorkFilter) => void;
  epics: Epic[];
  storyTypes: string[];
};

function valueOptions(field: ConditionField, epics: Epic[], storyTypes: string[]): Option[] | null {
  if (field === "epic") return epics.map(({ id, name }) => ({ value: id, label: name }));
  if (field === "storyType") return storyTypes.map((type) => ({ value: type, label: type }));
  if (field === "state") return WORKFLOW_STATE_TYPES.map((type) => ({ value: type, label: type }));
  return null;
}

function ValueField({
  label,
  condition,
  options,
  onChange,
}: {
  label: string;
  condition: WorkCondition;
  options: Option[] | null;
  onChange: (value: string) => void;
}) {
  if (options === null) {
    return (
      <Input
        aria-label={label}
        value={condition.value}
        placeholder="[WEB]"
        onChange={(event) => onChange(event.target.value)}
        className="w-40 bg-background"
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
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function WorkFilterBar({ filter, onChange, epics, storyTypes }: WorkFilterBarProps) {
  const setCondition = (index: number, condition: WorkCondition) =>
    onChange({
      ...filter,
      conditions: filter.conditions.map((current, at) => (at === index ? condition : current)),
    });
  return (
    <section
      aria-label="Filters"
      className="flex flex-col gap-3 rounded-xl border border-line-soft bg-surface p-4 print:hidden"
    >
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Match
          <select
            value={filter.match}
            onChange={(event) =>
              onChange({ ...filter, match: event.target.value as WorkFilter["match"] })
            }
            className={SELECT_CLASS}
          >
            <option value="all">All conditions</option>
            <option value="any">Any condition</option>
          </select>
        </label>
        <Button
          variant="soft"
          size="lg"
          className="px-3"
          onClick={() =>
            onChange({
              ...filter,
              conditions: [...filter.conditions, { field: "title", value: "" }],
            })
          }
        >
          Add condition
        </Button>
      </div>
      {filter.conditions.length === 0 ? null : (
        <ol className="flex flex-col gap-2">
          {filter.conditions.map((condition, index) => {
            const number = index + 1;
            return (
              <li key={index} className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Condition ${number} field`}
                  value={condition.field}
                  onChange={(event) =>
                    setCondition(index, { field: event.target.value as ConditionField, value: "" })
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
                  options={valueOptions(condition.field, epics, storyTypes)}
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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

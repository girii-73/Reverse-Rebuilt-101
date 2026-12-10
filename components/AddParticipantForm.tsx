"use client";

import { useId, useMemo, useState } from "react";
import { AlertTriangle, Plus, UserPlus } from "lucide-react";
import { normalizeParticipantName, type Team } from "@/lib/pairTeams";

interface AddParticipantFormProps {
  existingNames: readonly string[];
  teams?: readonly Team[];
  helperText?: string;
  variant?: "upload" | "toolbar";
  onAdd: (name: string, targetTeam?: number | "new") => void;
}

export function AddParticipantForm({
  existingNames,
  teams,
  helperText,
  variant = "upload",
  onAdd,
}: AddParticipantFormProps) {
  const inputId = useId();
  const selectId = useId();

  const [nameInput, setNameInput] = useState("");
  const [manualSelection, setManualSelection] = useState<string | null>(null);
  const [duplicatePending, setDuplicatePending] = useState<{
    name: string;
    target: number | "new" | undefined;
  } | null>(null);

  const openTeamOptions = useMemo(() => {
    if (!teams) return [];
    return teams
      .map((team, idx) => ({ team, idx }))
      .filter(({ team }) => team.members.length < 2);
  }, [teams]);

  const defaultSelectValue = useMemo(() => {
    if (!teams) return "new";
    if (openTeamOptions.length > 0) {
      return String(openTeamOptions[0].idx);
    }
    return "new";
  }, [teams, openTeamOptions]);

  const resolvedSelectValue = useMemo(() => {
    if (!teams) return "new";
    if (manualSelection === "new") return "new";
    if (manualSelection !== null) {
      const idx = Number(manualSelection);
      if (
        Number.isInteger(idx) &&
        teams[idx] &&
        teams[idx].members.length < 2
      ) {
        return manualSelection;
      }
    }
    return defaultSelectValue;
  }, [teams, manualSelection, defaultSelectValue]);

  const parseTarget = (): number | "new" | undefined => {
    if (!teams) return undefined;
    if (resolvedSelectValue === "new") return "new";
    const idx = Number(resolvedSelectValue);
    if (Number.isInteger(idx) && teams[idx] && teams[idx].members.length < 2) {
      return idx;
    }
    return "new";
  };

  const commitAdd = (
    normalizedName: string,
    target: number | "new" | undefined
  ) => {
    onAdd(normalizedName, target);
    setNameInput("");
    setDuplicatePending(null);
    setManualSelection(null);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const normalized = normalizeParticipantName(nameInput);
    if (!normalized) {
      setDuplicatePending(null);
      return;
    }

    const target = parseTarget();
    const exists = existingNames.some(
      (existing) => existing.toLowerCase() === normalized.toLowerCase()
    );

    if (exists) {
      setDuplicatePending({ name: normalized, target });
      return;
    }

    commitAdd(normalized, target);
  };

  const isToolbar = variant === "toolbar";

  return (
    <div
      className={
        isToolbar
          ? "w-full pt-4 mt-4 border-t-[3px] border-ink"
          : "rounded-[8px] border-[3px] border-ink bg-cream p-3.5 sm:p-4"
      }
    >
      {helperText && (
        <p className="mb-2.5 text-xs sm:text-sm font-semibold text-ink flex items-center gap-1.5">
          <UserPlus className="w-4 h-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
          <span>{helperText}</span>
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className={`flex flex-col sm:flex-row sm:items-end gap-2.5 ${
          isToolbar ? "flex-wrap" : ""
        }`}
      >
        <div className="flex-1 min-w-[180px]">
          <label
            htmlFor={inputId}
            className="block mb-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted"
          >
            Add participant
          </label>
          <input
            id={inputId}
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (duplicatePending) setDuplicatePending(null);
            }}
            placeholder="Type participant full name..."
            className="neo-focus w-full rounded-[8px] border-[3px] border-ink bg-white px-3 py-2 font-sans text-sm font-semibold text-ink placeholder:text-muted/75 shadow-[3px_3px_0_0_#14100E]"
          />
        </div>

        {teams && teams.length > 0 && (
          <div className="w-full sm:w-auto sm:min-w-[195px]">
            <label
              htmlFor={selectId}
              className="block mb-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted"
            >
              Place in
            </label>
            <select
              id={selectId}
              value={resolvedSelectValue}
              onChange={(e) => {
                setManualSelection(e.target.value);
                if (duplicatePending) {
                  const v = e.target.value;
                  setDuplicatePending((prev) =>
                    prev
                      ? {
                          ...prev,
                          target: v === "new" ? "new" : Number(v),
                        }
                      : null
                  );
                }
              }}
              className="neo-focus w-full rounded-[8px] border-[3px] border-ink bg-white px-2.5 py-2 font-mono text-xs font-bold text-ink shadow-[3px_3px_0_0_#14100E] cursor-pointer"
            >
              {openTeamOptions.map(({ team, idx }) => (
                <option key={team.teamNumber} value={String(idx)}>
                  Team {team.teamNumber} ({team.members[0] ?? "Empty"} — 1 spot)
                </option>
              ))}
              <option value="new">
                + New team (Team {teams.length + 1})
              </option>
            </select>
          </div>
        )}

        <button
          type="submit"
          className="neo-btn-sm neo-focus shrink-0 bg-coral text-ink font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2 inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          <span>ADD</span>
        </button>
      </form>

      {duplicatePending && (
        <div
          role="status"
          className="mt-3 neo-card-sm bg-yellow p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-ink">
            <AlertTriangle
              className="w-4 h-4 shrink-0 stroke-[2.5]"
              aria-hidden="true"
            />
            <span>{duplicatePending.name} is already in the list</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                commitAdd(duplicatePending.name, duplicatePending.target)
              }
              className="neo-btn-sm neo-focus bg-white text-ink font-mono text-xs font-bold uppercase px-3 py-1.5"
            >
              Add anyway
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

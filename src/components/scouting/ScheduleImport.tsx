"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, ClipboardPaste, Trash2, X } from "lucide-react";
import { MatchSchedule, ScheduledMatch, parseSchedule } from "../../lib/scouting";
import { inputClass, useTapToConfirm } from "./ScoutControls";

interface ScheduleImportProps {
  schedule: MatchSchedule | null;
  onSave: (eventName: string, matches: ScheduledMatch[]) => Promise<void>;
  onClear: () => Promise<void>;
}

/** Paste-once match schedule shared by every scouter (stored at scouting/schedule). */
export default function ScheduleImport({ schedule, onSave, onClear }: ScheduleImportProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [eventName, setEventName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearError, setClearError] = useState<string | null>(null);
  // window.confirm() is auto-cancelled by some embedded browsers, so confirm in-page.
  const { armed, confirm } = useTapToConfirm();

  const parsed = useMemo(() => (text.trim() ? parseSchedule(text) : null), [text]);
  const teamCount = useMemo(() => {
    if (!parsed) return 0;
    const teams = new Set<number>();
    parsed.matches.forEach((m) => [...m.red, ...m.blue].forEach((t) => teams.add(t.teamNumber)));
    return teams.size;
  }, [parsed]);

  const close = () => {
    setOpen(false);
    setText("");
    setEventName("");
    setError(null);
  };

  const handleSave = async () => {
    if (!parsed || parsed.matches.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await onSave((eventName.trim() || parsed.eventName).slice(0, 80), parsed.matches);
      close();
    } catch (err) {
      console.error("Schedule save failed:", err);
      setError("Couldn't save the schedule. Check your connection and database rules.");
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () =>
    confirm("clear", async () => {
      setClearError(null);
      try {
        await onClear();
      } catch (err) {
        console.error("Schedule clear failed:", err);
        setClearError("Couldn't remove the schedule.");
      }
    });

  if (!open) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-zinc-900 bg-zinc-950 p-4">
        <CalendarClock className="h-5 w-5 shrink-0 text-zinc-500" />
        <div className="min-w-0 flex-1">
          {schedule ? (
            <>
              <p className="truncate text-sm font-black text-white">
                {schedule.eventName || "Match schedule"}
              </p>
              <p className={`truncate text-[11px] ${armed === "clear" ? "font-bold text-red-400" : "text-zinc-500"}`}>
                {armed === "clear"
                  ? "Tap the red button again to remove it for everyone"
                  : clearError ??
                    `${schedule.matches.length} qualification matches · added by ${schedule.importedByEmail}`}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-black text-white">No match schedule yet</p>
              <p className="text-[11px] text-zinc-500">
                Paste it once and everyone picks matches and teams from a list.
              </p>
            </>
          )}
        </div>
        {schedule && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={armed === "clear" ? "Tap again to remove schedule" : "Remove schedule"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
              armed === "clear"
                ? "bg-red-600 text-white"
                : "text-zinc-600 hover:bg-red-950/40 hover:text-red-400"
            }`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-black transition ${
            schedule
              ? "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
              : "bg-white text-black hover:bg-zinc-200"
          }`}
        >
          <ClipboardPaste className="h-4 w-4" />
          {schedule ? "Replace" : "Paste schedule"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-zinc-700 bg-zinc-950 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-white">Paste match schedule</p>
          <p className="mt-1 text-xs text-zinc-500">
            On FTC Events open the event&apos;s <span className="text-zinc-300">Qualifications</span>{" "}
            page, select all (Ctrl+A), copy, and paste it here. Extra page text is ignored.
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Cancel"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder={"Qualification 1\nSat 12/12 - 11:01 AM\n35790\nNuclear Narwhals\n…"}
        className={`${inputClass} resize-y select-text font-sans text-sm`}
        autoFocus
      />
      {parsed && (
        <>
          {parsed.matches.length > 0 ? (
            <>
              <p className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs font-semibold text-emerald-300">
                Found {parsed.matches.length} matches and {teamCount} teams
                {parsed.matches.length > 0 &&
                  ` (Q${parsed.matches[0].matchNumber}–Q${parsed.matches[parsed.matches.length - 1].matchNumber})`}
                .
              </p>
              <label className="block space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Event name
                </span>
                <input
                  value={eventName || parsed.eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="Optional"
                  className={`${inputClass} select-text`}
                />
              </label>
            </>
          ) : (
            <p className="rounded-xl border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs font-semibold text-red-300">
              No matches found. Make sure the text includes lines like &quot;Qualification 1&quot;
              followed by four team numbers and names.
            </p>
          )}
        </>
      )}
      {schedule && parsed && parsed.matches.length > 0 && (
        <p className="text-xs font-semibold text-amber-300">
          This replaces the current schedule
          {schedule.eventName ? ` (${schedule.eventName})` : ""} for everyone. Scouting reports are
          kept.
        </p>
      )}
      {error && <p className="text-xs font-semibold text-red-300">{error}</p>}
      <button
        type="button"
        onClick={handleSave}
        disabled={!parsed || parsed.matches.length === 0 || saving}
        className="min-h-[48px] w-full rounded-xl bg-white text-sm font-black text-black transition hover:bg-zinc-200 disabled:opacity-40"
      >
        {saving ? "Saving…" : schedule ? "Replace schedule for everyone" : "Save schedule for everyone"}
      </button>
    </div>
  );
}

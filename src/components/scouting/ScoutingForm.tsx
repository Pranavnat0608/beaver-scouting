"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Send,
} from "lucide-react";
import {
  ACCURACY_OPTIONS,
  ALLIANCE_OPTIONS,
  AUTO_PATHING_OPTIONS,
  AUTO_TIP_OPTIONS,
  Accuracy,
  Alliance,
  AutoPathing,
  BOTTOM_NECTAR_OPTIONS,
  BottomNectar,
  CAPACITY_OPTIONS,
  CYCLE_SPEED_OPTIONS,
  CycleSpeed,
  DEFENSE_OPTIONS,
  DefenseRating,
  INTAKE_OPTIONS,
  ISSUE_OPTIONS,
  IntakeCapability,
  MatchReport,
  MatchReportInput,
  MatchSchedule,
  PENALTY_OPTIONS,
  POLLINATOR_1_TIPS,
  POLLINATOR_2_TIPS,
  PRELOAD_OPTIONS,
  Penalty,
  PitReport,
  PitReportInput,
  ROLE_OPTIONS,
  RobotIssue,
  RoleTag,
  SCORING_ZONE_OPTIONS,
  SHOOTING_ZONE_OPTIONS,
  STATIONS,
  START_POSITION_OPTIONS,
  SWARM_MAX_PER_ROBOT,
  ScheduledMatch,
  ScoringZone,
  ScoutMode,
  ShootingZone,
  StartPosition,
  TOP_NECTAR_OPTIONS,
  TopNectarSteal,
  estimatedPoints,
  swarmPoints,
  teamAtStation,
} from "../../lib/scouting";
import {
  Counter,
  FieldLabel,
  FormSection,
  MultiPillGroup,
  NotesField,
  PillGroup,
  YesNo,
  inputClass,
  useTapToConfirm,
} from "./ScoutControls";
import ScheduleImport from "./ScheduleImport";

interface MatchFormState {
  /** Schedule mode: the scouter's driver-station slot (index into STATIONS). Kept across matches. */
  station: number | null;
  /** True when the scouter is typing the team in instead of using the schedule. */
  manual: boolean;
  matchNumber: string;
  teamNumber: string;
  teamName: string;
  alliance: Alliance | null;
  startPosition: StartPosition | null;
  preloadedPollen: number | null;
  autoLeave: boolean | null;
  autoPark: boolean | null;
  autoPollen: number;
  autoNectar: number;
  autoTips: number | null;
  pathing: AutoPathing | null;
  autoNotes: string;
  telePollen: number;
  teleNectar: number;
  teleTips: number;
  accuracy: Accuracy | null;
  zone: ShootingZone | null;
  cycleSpeed: CycleSpeed | null;
  bottomNectar: BottomNectar | null;
  topNectar: TopNectarSteal | null;
  teleNotes: string;
  telePark: boolean | null;
  issues: RobotIssue[];
  penalty: Penalty | null;
  role: RoleTag | null;
  defense: DefenseRating | null;
  endNotes: string;
  allianceTips: string;
}

interface PitFormState {
  manual: boolean;
  teamNumber: string;
  teamName: string;
  intake: IntakeCapability | null;
  capacity: number | null;
  zones: ScoringZone[];
  buildNotes: string;
}

/** Fields kept when the form is cleared: match position, not observations. */
const emptyMatch = (
  keep: Pick<MatchFormState, "matchNumber" | "station" | "manual"> = {
    matchNumber: "",
    station: null,
    manual: false,
  },
): MatchFormState => ({
  ...keep,
  teamNumber: "",
  teamName: "",
  alliance: null,
  startPosition: null,
  preloadedPollen: null,
  autoLeave: null,
  autoPark: null,
  autoPollen: 0,
  autoNectar: 0,
  autoTips: null,
  pathing: null,
  autoNotes: "",
  telePollen: 0,
  teleNectar: 0,
  teleTips: 0,
  accuracy: null,
  zone: null,
  cycleSpeed: null,
  bottomNectar: null,
  topNectar: null,
  teleNotes: "",
  telePark: null,
  issues: [],
  penalty: null,
  role: null,
  defense: null,
  endNotes: "",
  allianceTips: "",
});

const emptyPit = (manual = false): PitFormState => ({
  manual,
  teamNumber: "",
  teamName: "",
  intake: null,
  capacity: null,
  zones: [],
  buildNotes: "",
});

const DRAFT_KEY = "beaver-scouting-draft-v2";

interface Draft {
  mode: ScoutMode;
  match: MatchFormState;
  pit: PitFormState;
}

const readStorage = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeStorage = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode) — drafts just won't persist */
  }
};
const readDraft = (): Draft | null => {
  const raw = readStorage(DRAFT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return {
      mode: parsed.mode === "pit" ? "pit" : "match",
      match: { ...emptyMatch(), ...parsed.match },
      pit: { ...emptyPit(), ...parsed.pit },
    };
  } catch {
    return null;
  }
};

const parsePositiveInt = (value: string) => {
  const n = Number.parseInt(value.trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 6);

const matchKeep = (m: MatchFormState) => ({
  matchNumber: m.matchNumber,
  station: m.station,
  manual: m.manual,
});
const isMatchDirty = (m: MatchFormState) =>
  JSON.stringify(m) !== JSON.stringify(emptyMatch(matchKeep(m)));
const isPitDirty = (p: PitFormState) => JSON.stringify(p) !== JSON.stringify(emptyPit(p.manual));

const selectClass = `${inputClass} appearance-none py-0 text-base font-black`;

interface ScoutingFormProps {
  matchReports: MatchReport[];
  pitReports: PitReport[];
  schedule: MatchSchedule | null;
  onSubmitMatch: (input: MatchReportInput) => Promise<void>;
  onSubmitPit: (input: PitReportInput) => Promise<void>;
  onSaveSchedule: (eventName: string, matches: ScheduledMatch[]) => Promise<void>;
  onClearSchedule: () => Promise<void>;
}

export default function ScoutingForm({
  matchReports,
  pitReports,
  schedule,
  onSubmitMatch,
  onSubmitPit,
  onSaveSchedule,
  onClearSchedule,
}: ScoutingFormProps) {
  // This component only mounts on the client after auth resolves, so reading
  // localStorage in lazy initializers can't cause a hydration mismatch.
  const [initialDraft] = useState(readDraft);
  const [mode, setMode] = useState<ScoutMode>(initialDraft?.mode ?? "match");
  const [match, setMatch] = useState<MatchFormState>(initialDraft?.match ?? emptyMatch());
  const [pit, setPit] = useState<PitFormState>(initialDraft?.pit ?? emptyPit());
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const dirty =
      isMatchDirty(match) || isPitDirty(pit) || match.station !== null || match.matchNumber !== "";
    writeStorage(DRAFT_KEY, dirty ? JSON.stringify({ mode, match, pit }) : null);
  }, [mode, match, pit]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const eventName = schedule?.eventName ?? "";
  const useScheduleForMatch = Boolean(schedule) && !match.manual;
  const useScheduleForPit = Boolean(schedule) && !pit.manual;

  const knownNames = useMemo(() => {
    const names = new Map<number, string>();
    [...matchReports, ...pitReports]
      .sort((a, b) => a.createdAt - b.createdAt)
      .forEach((r) => r.teamName && names.set(r.teamNumber, r.teamName));
    schedule?.matches.forEach((m) =>
      [...m.red, ...m.blue].forEach((t) => t.teamName && names.set(t.teamNumber, t.teamName)),
    );
    return names;
  }, [matchReports, pitReports, schedule]);

  // Who has already been scouted, per match, for this event.
  const scoutedByMatch = useMemo(() => {
    const map = new Map<number, Set<number>>();
    matchReports
      .filter((r) => r.eventName === eventName)
      .forEach((r) => {
        if (!map.has(r.matchNumber)) map.set(r.matchNumber, new Set());
        map.get(r.matchNumber)!.add(r.teamNumber);
      });
    return map;
  }, [matchReports, eventName]);

  const pitScouted = useMemo(
    () => new Set(pitReports.filter((p) => p.eventName === eventName).map((p) => p.teamNumber)),
    [pitReports, eventName],
  );

  // Default to the first scheduled match after the latest one anyone has scouted.
  const suggestedMatch = useMemo(() => {
    if (!schedule) return null;
    const latest = Math.max(0, ...scoutedByMatch.keys());
    return (
      schedule.matches.find((m) => m.matchNumber > latest) ??
      schedule.matches[schedule.matches.length - 1]
    ).matchNumber;
  }, [schedule, scoutedByMatch]);

  const selectedMatchNumber = parsePositiveInt(match.matchNumber) ?? suggestedMatch;
  const scheduledMatch =
    schedule?.matches.find((m) => m.matchNumber === selectedMatchNumber) ?? null;
  const stationTeam =
    scheduledMatch && match.station !== null ? teamAtStation(scheduledMatch, match.station) : null;

  const scheduleTeams = useMemo(() => {
    if (!schedule) return [];
    const teams = new Map<number, string>();
    schedule.matches.forEach((m) =>
      [...m.red, ...m.blue].forEach((t) => teams.set(t.teamNumber, t.teamName)),
    );
    return [...teams.entries()]
      .map(([teamNumber, teamName]) => ({ teamNumber, teamName }))
      .sort((a, b) => a.teamNumber - b.teamNumber);
  }, [schedule]);

  const updateMatch = <K extends keyof MatchFormState>(key: K, value: MatchFormState[K]) => {
    setErrors([]);
    setMatch((prev) => ({ ...prev, [key]: value }));
  };
  const updatePit = <K extends keyof PitFormState>(key: K, value: PitFormState[K]) => {
    setErrors([]);
    setPit((prev) => ({ ...prev, [key]: value }));
  };

  const stepMatch = (direction: -1 | 1) => {
    if (!schedule || selectedMatchNumber === null) return;
    const idx = schedule.matches.findIndex((m) => m.matchNumber === selectedMatchNumber);
    const next = schedule.matches[idx + direction];
    if (next) updateMatch("matchNumber", String(next.matchNumber));
  };

  // Manual entry: fill in a known team name unless the scouter typed their own.
  const handleTeamNumber = (raw: string, target: "match" | "pit") => {
    const value = digitsOnly(raw);
    const apply = (prev: { teamNumber: string; teamName: string }) => {
      const prevKnown = knownNames.get(Number(prev.teamNumber)) ?? "";
      const nextKnown = knownNames.get(Number(value)) ?? "";
      const nameWasAuto = prev.teamName === "" || prev.teamName === prevKnown;
      return { teamNumber: value, teamName: nameWasAuto ? nextKnown : prev.teamName };
    };
    setErrors([]);
    if (target === "match") setMatch((prev) => ({ ...prev, ...apply(prev) }));
    else setPit((prev) => ({ ...prev, ...apply(prev) }));
  };

  const matchInput = ((): MatchReportInput => {
    const allianceTips = match.allianceTips.trim() === "" ? null : Number(match.allianceTips);
    const fromSchedule = useScheduleForMatch && match.station !== null;
    const team = fromSchedule ? stationTeam : null;
    return {
      eventName,
      matchNumber: (useScheduleForMatch ? selectedMatchNumber : parsePositiveInt(match.matchNumber)) ?? 0,
      teamNumber: fromSchedule ? (team?.teamNumber ?? 0) : (parsePositiveInt(match.teamNumber) ?? 0),
      teamName: fromSchedule ? (team?.teamName ?? "") : match.teamName.trim(),
      alliance: fromSchedule
        ? STATIONS[match.station!].alliance
        : (match.alliance ?? "red"),
      startPosition: match.startPosition,
      preloadedPollen: match.preloadedPollen ?? 0,
      auto: {
        leave: match.autoLeave === true,
        park: match.autoPark === true,
        hiveLaunches: { pollen: match.autoPollen, nectar: match.autoNectar },
        hiveTips: match.autoTips ?? 0,
        pathing: match.pathing,
        notes: match.autoNotes.trim(),
      },
      teleop: {
        hiveLaunches: { pollen: match.telePollen, nectar: match.teleNectar },
        hiveTipsContributed: match.teleTips,
        accuracy: match.accuracy,
        zone: match.zone,
        cycleSpeed: match.cycleSpeed,
        bottomNectar: match.bottomNectar,
        topNectarSteal: match.topNectar,
        notes: match.teleNotes.trim(),
      },
      endgame: {
        park: match.telePark === true,
        issues: match.issues,
        penalty: match.penalty,
        role: match.role,
        defense: match.defense,
        notes: match.endNotes.trim(),
      },
      allianceHiveTips: allianceTips !== null && Number.isFinite(allianceTips) ? allianceTips : null,
    };
  })();

  const duplicate =
    mode !== "match" || !matchInput.matchNumber || !matchInput.teamNumber
      ? null
      : (
      matchReports.find(
        (r) =>
          r.eventName === matchInput.eventName &&
          r.matchNumber === matchInput.matchNumber &&
          r.teamNumber === matchInput.teamNumber,
      ) ?? null);

  const validateMatch = () => {
    const missing: string[] = [];
    if (useScheduleForMatch) {
      if (!scheduledMatch) missing.push("Match");
      if (match.station === null) missing.push("Team");
    } else {
      if (!parsePositiveInt(match.matchNumber)) missing.push("Match #");
      if (!parsePositiveInt(match.teamNumber)) missing.push("Team #");
      if (!match.alliance) missing.push("Alliance");
    }
    if (match.autoLeave === null) missing.push("Auto Leave");
    if (match.autoPark === null) missing.push("Auto Park");
    if (match.telePark === null) missing.push("TeleOp Park");
    return missing;
  };
  const validatePit = () => (parsePositiveInt(pit.teamNumber) ? [] : ["Team"]);

  const handleSubmit = async () => {
    const missing = mode === "match" ? validateMatch() : validatePit();
    if (missing.length) {
      setErrors(missing);
      return;
    }
    setSubmitting(true);
    setErrors([]);
    try {
      if (mode === "match") {
        await onSubmitMatch(matchInput);
        setToast(`Saved team ${matchInput.teamNumber} · match ${matchInput.matchNumber}`);
        // Advance to the next match; schedule scouters keep their station slot.
        let nextMatch = String(matchInput.matchNumber + 1);
        if (useScheduleForMatch && schedule) {
          const idx = schedule.matches.findIndex((m) => m.matchNumber === matchInput.matchNumber);
          nextMatch = String(
            (schedule.matches[idx + 1] ?? schedule.matches[idx]).matchNumber,
          );
        }
        setMatch(emptyMatch({ matchNumber: nextMatch, station: match.station, manual: match.manual }));
      } else {
        const team = parsePositiveInt(pit.teamNumber)!;
        await onSubmitPit({
          eventName,
          teamNumber: team,
          teamName: pit.teamName.trim(),
          intake: pit.intake,
          capacity: pit.capacity,
          zones: pit.zones,
          buildNotes: pit.buildNotes.trim(),
        });
        setToast(`Saved pit report for team ${team}`);
        setPit(emptyPit(pit.manual));
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Scouting submit failed:", error);
      setErrors([
        error instanceof Error && /permission/i.test(error.message)
          ? "Permission denied — the database rules may not allow the scouting/ path yet."
          : "Couldn't save. Check your connection; your entries are kept as a draft.",
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  // Tap-twice reset (window.confirm() is auto-cancelled by some embedded browsers).
  const { armed: resetArmed, confirm: confirmReset } = useTapToConfirm();
  const handleReset = () => {
    const clear = () => {
      setErrors([]);
      if (mode === "match") setMatch(emptyMatch(matchKeep(match)));
      else setPit(emptyPit(pit.manual));
    };
    const dirty = mode === "match" ? isMatchDirty(match) : isPitDirty(pit);
    if (dirty) confirmReset("reset", clear);
    else clear();
  };

  const swarm = swarmPoints(matchInput);
  const est = estimatedPoints(matchInput);
  const allianceTipsNum = matchInput.allianceHiveTips;
  const scoutedThisMatch = selectedMatchNumber !== null ? scoutedByMatch.get(selectedMatchNumber) : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 md:px-0">
      <ScheduleImport schedule={schedule} onSave={onSaveSchedule} onClear={onClearSchedule} />

      <div
        role="tablist"
        aria-label="Scouting mode"
        className="grid grid-cols-2 gap-1 rounded-2xl border border-zinc-800 bg-zinc-950 p-1"
      >
        {(
          [
            ["match", "Match Scouting"],
            ["pit", "Pit Scouting"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setErrors([]);
              setMode(value);
            }}
            className={`min-h-[44px] rounded-xl text-sm font-black transition ${
              mode === value ? "bg-white text-black" : "text-zinc-400 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "match" ? (
        <>
          <FormSection step="Section 1" title="Match & Robot Metadata">
            {useScheduleForMatch && schedule ? (
              <>
                <div className="space-y-2">
                  <FieldLabel htmlFor="scout-match-select">
                    Match <span className="text-red-400">*</span>
                  </FieldLabel>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-label="Previous match"
                      onClick={() => stepMatch(-1)}
                      className="flex min-h-[48px] w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <select
                      id="scout-match-select"
                      value={selectedMatchNumber ?? ""}
                      onChange={(e) => updateMatch("matchNumber", e.target.value)}
                      className={`${selectClass} min-h-[48px] text-center`}
                    >
                      {schedule.matches.map((m) => {
                        const done = scoutedByMatch.get(m.matchNumber)?.size ?? 0;
                        return (
                          <option key={m.matchNumber} value={m.matchNumber}>
                            {`Q${m.matchNumber}${m.time ? ` · ${m.time}` : ""}${done ? ` · ${done}/4 scouted` : ""}`}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      aria-label="Next match"
                      onClick={() => stepMatch(1)}
                      className="flex min-h-[48px] w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {scheduledMatch && (
                  <div className="space-y-2" role="radiogroup" aria-label="Team">
                    <FieldLabel hint="Your slot stays picked for the next match">
                      Team <span className="text-red-400">*</span>
                    </FieldLabel>
                    <div className="grid grid-cols-2 gap-2">
                      {STATIONS.map((slot, i) => {
                        const team = teamAtStation(scheduledMatch, i);
                        const active = match.station === i;
                        const done = team ? scoutedThisMatch?.has(team.teamNumber) : false;
                        const red = slot.alliance === "red";
                        return (
                          <button
                            key={slot.label}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => updateMatch("station", active ? null : i)}
                            className={`relative flex min-h-[64px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                              active
                                ? red
                                  ? "border-red-400 bg-red-600 text-white"
                                  : "border-blue-400 bg-blue-600 text-white"
                                : red
                                  ? "border-red-900/70 bg-red-950/30 text-white hover:border-red-700"
                                  : "border-blue-900/70 bg-blue-950/30 text-white hover:border-blue-700"
                            }`}
                          >
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider ${
                                active ? "text-white/70" : red ? "text-red-400" : "text-blue-400"
                              }`}
                            >
                              {slot.label}
                            </span>
                            <span className="text-lg font-black leading-tight tabular-nums">
                              {team?.teamNumber ?? "—"}
                            </span>
                            <span
                              className={`w-full truncate text-xs font-semibold ${active ? "text-white/80" : "text-zinc-400"}`}
                            >
                              {team?.teamName}
                            </span>
                            {done && (
                              <span
                                className="absolute right-2 top-2 flex items-center gap-0.5 rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-black text-emerald-300"
                                title="Already scouted"
                              >
                                <Check className="h-3 w-3" />
                                done
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => updateMatch("manual", true)}
                  className="min-h-[44px] text-xs font-bold text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
                >
                  Team not on the schedule? Enter it manually
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <FieldLabel htmlFor="scout-match">
                      Match # <span className="text-red-400">*</span>
                    </FieldLabel>
                    <input
                      id="scout-match"
                      inputMode="numeric"
                      value={match.matchNumber}
                      onChange={(e) => updateMatch("matchNumber", digitsOnly(e.target.value))}
                      placeholder="12"
                      className={`${inputClass} select-text text-lg font-black`}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel htmlFor="scout-team">
                      Team # <span className="text-red-400">*</span>
                    </FieldLabel>
                    <input
                      id="scout-team"
                      inputMode="numeric"
                      value={match.teamNumber}
                      onChange={(e) => handleTeamNumber(e.target.value, "match")}
                      placeholder="12345"
                      className={`${inputClass} select-text text-lg font-black`}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <FieldLabel htmlFor="scout-team-name" hint="Optional">
                    Team name
                  </FieldLabel>
                  <input
                    id="scout-team-name"
                    value={match.teamName}
                    maxLength={60}
                    onChange={(e) => updateMatch("teamName", e.target.value)}
                    placeholder="Auto-fills for known teams"
                    className={`${inputClass} select-text`}
                  />
                </div>
                <PillGroup
                  label="Alliance"
                  required
                  options={ALLIANCE_OPTIONS}
                  value={match.alliance}
                  onChange={(v) => updateMatch("alliance", v)}
                  columns={2}
                  toneFor={(v) => v}
                />
                {schedule && (
                  <button
                    type="button"
                    onClick={() => updateMatch("manual", false)}
                    className="min-h-[44px] text-xs font-bold text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
                  >
                    ← Back to picking from the schedule
                  </button>
                )}
              </>
            )}

            {duplicate && (
              <p className="flex items-start gap-2 rounded-xl border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Team {duplicate.teamNumber} in match {duplicate.matchNumber} was already scouted by{" "}
                {duplicate.createdByEmail}. Submitting adds a second report.
              </p>
            )}
            <PillGroup
              label="Starting Position"
              options={START_POSITION_OPTIONS}
              value={match.startPosition}
              onChange={(v) => updateMatch("startPosition", v)}
              columns={2}
            />
            <PillGroup
              label="Pre-loaded Pollen"
              hint="Up to 4"
              options={PRELOAD_OPTIONS}
              value={match.preloadedPollen}
              onChange={(v) => updateMatch("preloadedPollen", v)}
              columns={5}
            />
          </FormSection>

          <FormSection step="Section 2" title="Autonomous" subtitle="First 30 seconds">
            <div className="grid gap-5 sm:grid-cols-2">
              <YesNo
                label="Auto Leave"
                hint="+3 pts"
                required
                value={match.autoLeave}
                onChange={(v) => updateMatch("autoLeave", v)}
              />
              <YesNo
                label="Auto Park"
                hint="+5 pts"
                required
                value={match.autoPark}
                onChange={(v) => updateMatch("autoPark", v)}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Counter
                label="Auto Hive Launches · Pollen"
                value={match.autoPollen}
                onChange={(v) => updateMatch("autoPollen", v)}
              />
              <Counter
                label="Auto Hive Launches · Nectar"
                value={match.autoNectar}
                onChange={(v) => updateMatch("autoNectar", v)}
              />
            </div>
            <PillGroup
              label="Auto Hive Tip Triggered"
              hint="+20 pts each"
              options={AUTO_TIP_OPTIONS}
              value={match.autoTips}
              onChange={(v) => updateMatch("autoTips", v)}
              columns={3}
            />
            <PillGroup
              label="Pathing & Reliability"
              options={AUTO_PATHING_OPTIONS}
              value={match.pathing}
              onChange={(v) => updateMatch("pathing", v)}
              toneFor={(v) => (v === "clean" ? "good" : v === "stalled" ? "bad" : "default")}
            />
            <NotesField
              id="scout-auto-notes"
              label="Auto Routine Notes"
              value={match.autoNotes}
              onChange={(v) => updateMatch("autoNotes", v)}
              placeholder="AprilTag / vision aiming, starting-side route, reliability…"
            />
          </FormSection>

          <FormSection
            step="Section 3"
            title="TeleOp & Last 60 Seconds"
            subtitle="2 minutes · Nectar may not enter Flowers until 1:00 remains"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Counter
                label="TeleOp Hive Launches · Pollen"
                value={match.telePollen}
                onChange={(v) => updateMatch("telePollen", v)}
              />
              <Counter
                label="TeleOp Hive Launches · Nectar"
                hint="Heavier: tips faster"
                value={match.teleNectar}
                onChange={(v) => updateMatch("teleNectar", v)}
              />
            </div>
            <Counter
              label="TeleOp Hive Tips Contributed"
              hint="+20 pts each · unlocks off-field Nectar"
              value={match.teleTips}
              onChange={(v) => updateMatch("teleTips", v)}
            />
            <PillGroup
              label="Shooting Accuracy"
              options={ACCURACY_OPTIONS}
              value={match.accuracy}
              onChange={(v) => updateMatch("accuracy", v)}
              columns={4}
            />
            <PillGroup
              label="Preferred Shooting Zone"
              options={SHOOTING_ZONE_OPTIONS}
              value={match.zone}
              onChange={(v) => updateMatch("zone", v)}
              columns={3}
            />
            <PillGroup
              label="Cycle Speed"
              options={CYCLE_SPEED_OPTIONS}
              value={match.cycleSpeed}
              onChange={(v) => updateMatch("cycleSpeed", v)}
              columns={3}
            />
            <PillGroup
              label="Bottom Nectar Placement"
              hint="+5 pt bonus per Flower"
              options={BOTTOM_NECTAR_OPTIONS}
              value={match.bottomNectar}
              onChange={(v) => updateMatch("bottomNectar", v)}
            />
            <PillGroup
              label="Top Nectar / Flower Ownership Steal"
              hint="+2 pts per piece inside"
              options={TOP_NECTAR_OPTIONS}
              value={match.topNectar}
              onChange={(v) => updateMatch("topNectar", v)}
            />
            <NotesField
              id="scout-teleop-notes"
              label="TeleOp & Last-60s Flower/Hive Decisions"
              value={match.teleNotes}
              onChange={(v) => updateMatch("teleNotes", v)}
              placeholder="Do they pivot cleanly to Flowers at 1:00, or keep pushing Hive Tips for Pollinator RPs?"
            />
          </FormSection>

          <FormSection step="Section 4" title="Endgame & Qualitative Notes">
            <YesNo
              label="TeleOp Park in Loading Zone"
              hint="+5 pts"
              required
              value={match.telePark}
              onChange={(v) => updateMatch("telePark", v)}
            />
            <MultiPillGroup
              label="Robot Reliability / Issues"
              options={ISSUE_OPTIONS}
              value={match.issues}
              onChange={(v) => updateMatch("issues", v)}
              exclusive="none"
              toneFor={(v) => (v === "none" ? "good" : "bad")}
            />
            <PillGroup
              label="Penalties Observed"
              options={PENALTY_OPTIONS}
              value={match.penalty}
              onChange={(v) => updateMatch("penalty", v)}
              columns={3}
              toneFor={(v) => (v === "none" ? "good" : "bad")}
            />
            <PillGroup
              label="Role Tag"
              options={ROLE_OPTIONS}
              value={match.role}
              onChange={(v) => updateMatch("role", v)}
              columns={2}
            />
            <PillGroup
              label="Defense Capability & Resistance"
              options={DEFENSE_OPTIONS}
              value={match.defense}
              onChange={(v) => updateMatch("defense", v)}
              columns={2}
            />
            <div className="space-y-2">
              <FieldLabel htmlFor="scout-alliance-tips" hint="Optional · used for Pollinator RP rates">
                Alliance total Hive Tips at match end
              </FieldLabel>
              <div className="flex items-center gap-3">
                <input
                  id="scout-alliance-tips"
                  inputMode="numeric"
                  value={match.allianceTips}
                  onChange={(e) => updateMatch("allianceTips", digitsOnly(e.target.value).slice(0, 2))}
                  placeholder="—"
                  className={`${inputClass} w-24 select-text text-center text-lg font-black`}
                />
                {allianceTipsNum !== null && (
                  <div className="flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-wider">
                    <RpChip on={allianceTipsNum >= POLLINATOR_1_TIPS} label="Pollinator 1" />
                    <RpChip on={allianceTipsNum >= POLLINATOR_2_TIPS} label="Pollinator 2" />
                  </div>
                )}
              </div>
            </div>
            <NotesField
              id="scout-end-notes"
              label="Strengths, Weaknesses & Alliance Synergy Notes"
              value={match.endNotes}
              onChange={(v) => updateMatch("endNotes", v)}
              placeholder="Who would they pair best with for alliance selection?"
            />
          </FormSection>
        </>
      ) : (
        <FormSection step="Pit Scouting" title="Robot Capabilities">
          {useScheduleForPit ? (
            <div className="space-y-2">
              <FieldLabel
                htmlFor="pit-team-select"
                hint={`${pitScouted.size}/${scheduleTeams.length} teams pit scouted`}
              >
                Team <span className="text-red-400">*</span>
              </FieldLabel>
              <select
                id="pit-team-select"
                value={pit.teamNumber}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setErrors([]);
                  setPit((prev) => ({
                    ...prev,
                    teamNumber: e.target.value,
                    teamName: scheduleTeams.find((t) => t.teamNumber === n)?.teamName ?? "",
                  }));
                }}
                className={`${selectClass} min-h-[48px]`}
              >
                <option value="">Choose a team…</option>
                {scheduleTeams.map((t) => (
                  <option key={t.teamNumber} value={t.teamNumber}>
                    {`${pitScouted.has(t.teamNumber) ? "✓ " : ""}${t.teamNumber} · ${t.teamName}`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => updatePit("manual", true)}
                className="min-h-[44px] text-xs font-bold text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
              >
                Team not on the schedule? Enter it manually
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <FieldLabel htmlFor="pit-team">
                    Team # <span className="text-red-400">*</span>
                  </FieldLabel>
                  <input
                    id="pit-team"
                    inputMode="numeric"
                    value={pit.teamNumber}
                    onChange={(e) => handleTeamNumber(e.target.value, "pit")}
                    placeholder="12345"
                    className={`${inputClass} select-text text-lg font-black`}
                  />
                </div>
                <div className="space-y-2">
                  <FieldLabel htmlFor="pit-team-name" hint="Optional">
                    Team name
                  </FieldLabel>
                  <input
                    id="pit-team-name"
                    value={pit.teamName}
                    maxLength={60}
                    onChange={(e) => updatePit("teamName", e.target.value)}
                    className={`${inputClass} select-text`}
                  />
                </div>
              </div>
              {schedule && (
                <button
                  type="button"
                  onClick={() => updatePit("manual", false)}
                  className="min-h-[44px] text-xs font-bold text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
                >
                  ← Back to picking from the schedule
                </button>
              )}
            </>
          )}
          <PillGroup
            label="Intake Capability"
            options={INTAKE_OPTIONS}
            value={pit.intake}
            onChange={(v) => updatePit("intake", v)}
            columns={3}
          />
          <PillGroup
            label="Max Simultaneous Capacity"
            hint="Elements held"
            options={CAPACITY_OPTIONS}
            value={pit.capacity}
            onChange={(v) => updatePit("capacity", v)}
            columns={4}
          />
          <MultiPillGroup
            label="Scoring Zones Reached"
            options={SCORING_ZONE_OPTIONS}
            value={pit.zones}
            onChange={(v) => updatePit("zones", v)}
          />
          <NotesField
            id="pit-notes"
            label="Intake & Drivetrain Build Notes"
            value={pit.buildNotes}
            onChange={(v) => updatePit("buildNotes", v)}
            placeholder="Drivetrain type, intake style, shooter design, vision…"
          />
        </FormSection>
      )}

      {/* Sticky submit / reset bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-900 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/80">
        <div className="mx-auto w-full max-w-3xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-0">
          {errors.length > 0 && (
            <p
              role="alert"
              className="mb-2 rounded-xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-300"
            >
              {errors.length === 1 && errors[0].length > 30
                ? errors[0]
                : `Missing: ${errors.join(", ")}`}
            </p>
          )}
          {toast && errors.length === 0 && (
            <p
              role="status"
              className="mb-2 flex items-center gap-2 rounded-xl border border-emerald-900/60 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {toast}
            </p>
          )}
          <div className="flex items-center gap-2">
            {mode === "match" && (
              <div className="mr-auto min-w-0 leading-tight">
                <p className="truncate text-[10px] font-black uppercase tracking-wider text-zinc-500">
                  {matchInput.teamNumber
                    ? `Q${matchInput.matchNumber} · ${matchInput.teamNumber}`
                    : "Est. robot pts"}
                </p>
                <p className="whitespace-nowrap text-lg font-black tabular-nums text-white">
                  {est}
                  <span className="ml-2 text-xs font-bold text-zinc-500">
                    Swarm {swarm}/{SWARM_MAX_PER_ROBOT}
                  </span>
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              aria-label={resetArmed ? "Tap again to clear the form" : "Reset form"}
              className={`flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-bold transition disabled:opacity-50 ${
                resetArmed
                  ? "border-red-500 bg-red-600 text-white"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              } ${mode === "pit" ? "mr-auto" : ""}`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{resetArmed ? "Clear?" : "Reset"}</span>
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex min-h-[48px] min-w-[7.5rem] shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-black text-black transition hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-wait disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Saving…" : "Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RpChip({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={`rounded-lg border px-2 py-1 ${
        on
          ? "border-emerald-700 bg-emerald-950/50 text-emerald-300"
          : "border-zinc-800 bg-zinc-900 text-zinc-600"
      }`}
    >
      {label} {on ? "✓" : "✗"}
    </span>
  );
}

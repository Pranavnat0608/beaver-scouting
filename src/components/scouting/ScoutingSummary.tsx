"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  MessageSquareText,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  ACCURACY_OPTIONS,
  DEFENSE_OPTIONS,
  FLAG_META,
  INTAKE_OPTIONS,
  ISSUE_OPTIONS,
  MatchReport,
  NOTE_SECTION_LABELS,
  NoteSection,
  POLLINATOR_1_TIPS,
  POLLINATOR_2_TIPS,
  PitReport,
  ROLE_OPTIONS,
  SCORING_ZONE_OPTIONS,
  SWARM_MAX_PER_ROBOT,
  SWARM_RP_POINTS,
  TeamSummary,
  collectNotes,
  estimatedPoints,
  formatNum,
  formatPct,
  hiveTips,
  labelFor,
  projectAlliance,
  summarizeTeams,
  swarmPoints,
} from "../../lib/scouting";
import { inputClass, useTapToConfirm } from "./ScoutControls";

type SortKey = "est" | "hive" | "swarm" | "reliability" | "team";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "est", label: "Est. pts" },
  { value: "hive", label: "Hive Tips" },
  { value: "swarm", label: "Swarm" },
  { value: "reliability", label: "Reliable" },
  { value: "team", label: "Team #" },
];
const MAX_PICKS = 2;

interface ScoutingSummaryProps {
  matchReports: MatchReport[];
  pitReports: PitReport[];
  isSuperUser: boolean;
  onDeleteMatch: (report: MatchReport) => Promise<void>;
  onDeletePit: (report: PitReport) => Promise<void>;
}

export default function ScoutingSummary({
  matchReports,
  pitReports,
  isSuperUser,
  onDeleteMatch,
  onDeletePit,
}: ScoutingSummaryProps) {
  const [view, setView] = useState<"teams" | "notes">("teams");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("est");
  const [picks, setPicks] = useState<number[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [noteSection, setNoteSection] = useState<NoteSection | "all">("all");
  const [noteTeam, setNoteTeam] = useState<number | null>(null);

  const scopedMatches = matchReports;
  const scopedPits = pitReports;

  const teams = useMemo(
    () => summarizeTeams(scopedMatches, scopedPits),
    [scopedMatches, scopedPits],
  );
  const teamByNumber = useMemo(() => new Map(teams.map((t) => [t.teamNumber, t])), [teams]);

  const visibleTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? teams.filter(
          (t) => String(t.teamNumber).includes(q) || t.teamName.toLowerCase().includes(q),
        )
      : teams;
    const sorters: Record<SortKey, (a: TeamSummary, b: TeamSummary) => number> = {
      est: (a, b) => b.avgEstPoints - a.avgEstPoints,
      hive: (a, b) => b.avgHiveTips - a.avgHiveTips || b.bestHiveTips - a.bestHiveTips,
      swarm: (a, b) => b.avgSwarm - a.avgSwarm,
      reliability: (a, b) =>
        a.issueRate + a.foulRate - (b.issueRate + b.foulRate) || b.matches - a.matches,
      team: (a, b) => a.teamNumber - b.teamNumber,
    };
    return [...filtered].sort(
      (a, b) =>
        // Teams with match data rank above pit-only entries.
        Number(b.matches > 0) - Number(a.matches > 0) ||
        sorters[sort](a, b) ||
        a.teamNumber - b.teamNumber,
    );
  }, [teams, query, sort]);

  const pickedTeams = picks
    .map((n) => teamByNumber.get(n))
    .filter((t): t is TeamSummary => Boolean(t));
  const projection = projectAlliance(pickedTeams);

  const togglePick = (team: number) =>
    setPicks((prev) =>
      prev.includes(team)
        ? prev.filter((n) => n !== team)
        : [...prev, team].slice(-MAX_PICKS),
    );

  const notes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collectNotes(scopedMatches, scopedPits).filter(
      (n) =>
        (noteSection === "all" || n.section === noteSection) &&
        (noteTeam === null || n.teamNumber === noteTeam) &&
        (!q ||
          n.text.toLowerCase().includes(q) ||
          String(n.teamNumber).includes(q) ||
          n.teamName.toLowerCase().includes(q)),
    );
  }, [scopedMatches, scopedPits, noteSection, noteTeam, query]);

  // Tap-twice delete: window.confirm() is auto-cancelled by some embedded browsers.
  const { armed, confirm } = useTapToConfirm();
  const [actionError, setActionError] = useState<string | null>(null);
  const runDelete = async (action: () => Promise<void>) => {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      console.error(error);
      setActionError("Couldn't delete that report. Check your connection and permissions.");
    }
  };
  const confirmDeleteMatch = (report: MatchReport) =>
    confirm(`match-${report.id}`, () => runDelete(() => onDeleteMatch(report)));
  const confirmDeletePit = (report: PitReport) =>
    confirm(`pit-${report.id}`, () => runDelete(() => onDeletePit(report)));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 md:px-0">
      {/* Controls */}
      <div className="space-y-3 rounded-2xl border border-zinc-900 bg-zinc-950 p-4">
        <div>
          <label className="relative block">
            <span className="sr-only">Search teams and notes</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={view === "teams" ? "Search team # or name" : "Search notes, team # or name"}
              className={`${inputClass} select-text pl-9`}
            />
          </label>
        </div>
        <div
          role="tablist"
          aria-label="Summary view"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-zinc-800 bg-black p-1"
        >
          {(
            [
              ["teams", "Teams & Alliance", Users],
              ["notes", "Notes Feed", MessageSquareText],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={view === value}
              onClick={() => setView(value)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-black transition ${
                view === value ? "bg-white text-black" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-300"
        >
          {actionError}
        </p>
      )}

      {view === "teams" ? (
        <>
          <AllianceBoard
            picked={pickedTeams}
            projection={projection}
            onRemove={togglePick}
          />

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-zinc-500">
              Sort
            </span>
            {SORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={sort === s.value}
                onClick={() => setSort(s.value)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-bold transition ${
                  sort === s.value
                    ? "border-white bg-white text-black"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {visibleTeams.length === 0 ? (
            <EmptyState
              text={
                teams.length === 0
                  ? "No scouting reports yet. Submit one from the Scout tab."
                  : "No teams match that search."
              }
            />
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {visibleTeams.map((team, index) => (
                <TeamCard
                  key={team.teamNumber}
                  rank={team.matches > 0 ? index + 1 : null}
                  team={team}
                  picked={picks.includes(team.teamNumber)}
                  expanded={expanded === team.teamNumber}
                  matches={scopedMatches.filter((m) => m.teamNumber === team.teamNumber)}
                  isSuperUser={isSuperUser}
                  onTogglePick={() => togglePick(team.teamNumber)}
                  onToggleExpand={() =>
                    setExpanded((cur) => (cur === team.teamNumber ? null : team.teamNumber))
                  }
                  onShowNotes={() => {
                    setNoteTeam(team.teamNumber);
                    setQuery("");
                    setView("notes");
                  }}
                  armedKey={armed}
                  onDeleteMatch={confirmDeleteMatch}
                  onDeletePit={confirmDeletePit}
                />
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            {(["all", "pit", "auto", "teleop", "endgame"] as const).map((section) => (
              <button
                key={section}
                type="button"
                aria-pressed={noteSection === section}
                onClick={() => setNoteSection(section)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-bold transition ${
                  noteSection === section
                    ? "border-white bg-white text-black"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                {section === "all" ? "All notes" : NOTE_SECTION_LABELS[section]}
              </button>
            ))}
            {noteTeam !== null && (
              <button
                type="button"
                onClick={() => setNoteTeam(null)}
                className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-700 bg-amber-950/40 px-3 text-xs font-bold text-amber-300"
              >
                Team {noteTeam}
                <X className="h-3.5 w-3.5" aria-label="Clear team filter" />
              </button>
            )}
          </div>
          {notes.length === 0 ? (
            <EmptyState text="No notes match these filters." />
          ) : (
            <ul className="space-y-2">
              {notes.map((note) => (
                <li
                  key={note.key}
                  className="rounded-2xl border border-zinc-900 bg-zinc-950 p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <button
                      type="button"
                      onClick={() => setNoteTeam(note.teamNumber)}
                      className="text-sm font-black text-white hover:underline"
                    >
                      {note.teamNumber}
                      {note.teamName && (
                        <span className="ml-1.5 font-semibold text-zinc-400">{note.teamName}</span>
                      )}
                    </button>
                    <span className="rounded-md border border-zinc-800 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-zinc-400">
                      {NOTE_SECTION_LABELS[note.section]}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500">
                      {note.matchNumber !== null ? `Match ${note.matchNumber}` : "Pit"}
                      {note.eventName && ` · ${note.eventName}`}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200 select-text">
                    {note.text}
                  </p>
                  <p className="mt-2 text-[11px] text-zinc-600">
                    {note.createdByEmail} · {new Date(note.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-800 px-4 py-10 text-center text-sm text-zinc-500">
      {text}
    </div>
  );
}

function AllianceBoard({
  picked,
  projection,
  onRemove,
}: {
  picked: TeamSummary[];
  projection: ReturnType<typeof projectAlliance>;
  onRemove: (team: number) => void;
}) {
  return (
    <section className="rounded-2xl border border-zinc-900 bg-zinc-950 p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">
            Alliance Board
          </p>
          <h2 className="text-lg font-black tracking-tight text-white">Projected pairing</h2>
        </div>
        <p className="text-right text-[11px] text-zinc-500">
          Tap <span className="font-bold text-zinc-300">Pick</span> on up to {MAX_PICKS} teams
        </p>
      </div>
      {picked.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Pick teams below to project combined Swarm points and Hive Tips against the RP thresholds.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {picked.map((t) => (
              <button
                key={t.teamNumber}
                type="button"
                onClick={() => onRemove(t.teamNumber)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-black text-white"
              >
                {t.teamNumber}
                {t.teamName && <span className="font-semibold text-zinc-400">{t.teamName}</span>}
                <X className="h-4 w-4 text-zinc-500" aria-label={`Remove ${t.teamNumber}`} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <ProjectionTile
              label="Swarm RP"
              value={`${formatNum(projection.swarm)} / ${SWARM_RP_POINTS}`}
              ok={projection.swarmRp}
            />
            <ProjectionTile
              label="Pollinator 1"
              value={`${formatNum(projection.hiveTips)} / ${POLLINATOR_1_TIPS} tips`}
              ok={projection.pollinator1}
            />
            <ProjectionTile
              label="Pollinator 2"
              value={`${formatNum(projection.hiveTips)} / ${POLLINATOR_2_TIPS} tips`}
              ok={projection.pollinator2}
            />
            <ProjectionTile
              label="Est. robot pts"
              value={formatNum(projection.estPoints)}
              note="excl. Flowers"
            />
          </div>
        </div>
      )}
    </section>
  );
}

function ProjectionTile({
  label,
  value,
  ok,
  note,
}: {
  label: string;
  value: string;
  ok?: boolean;
  note?: string;
}) {
  const tone =
    ok === undefined
      ? "border-zinc-800 bg-black"
      : ok
        ? "border-emerald-800 bg-emerald-950/30"
        : "border-zinc-800 bg-black";
  return (
    <div className={`rounded-xl border px-3 py-2 ${tone}`}>
      <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
        {label}
        {ok !== undefined && (
          <span className={`ml-1.5 ${ok ? "text-emerald-400" : "text-zinc-600"}`}>
            {ok ? "✓ likely" : "✗ short"}
          </span>
        )}
      </p>
      <p className="text-base font-black tabular-nums text-white">{value}</p>
      {note && <p className="text-[10px] text-zinc-600">{note}</p>}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[10px] font-black uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="text-base font-black tabular-nums text-white">{value}</p>
      {sub && <p className="truncate text-[11px] text-zinc-500">{sub}</p>}
    </div>
  );
}

function TeamCard({
  rank,
  team,
  picked,
  expanded,
  matches,
  isSuperUser,
  onTogglePick,
  onToggleExpand,
  onShowNotes,
  armedKey,
  onDeleteMatch,
  onDeletePit,
}: {
  armedKey: string | null;
  rank: number | null;
  team: TeamSummary;
  picked: boolean;
  expanded: boolean;
  matches: MatchReport[];
  isSuperUser: boolean;
  onTogglePick: () => void;
  onToggleExpand: () => void;
  onShowNotes: () => void;
  onDeleteMatch: (report: MatchReport) => void;
  onDeletePit: (report: PitReport) => void;
}) {
  const issues = Object.entries(team.issueCounts)
    .map(([key, count]) => `${labelFor(ISSUE_OPTIONS, key as never)} ×${count}`)
    .join(", ");
  const sortedMatches = [...matches].sort((a, b) => a.matchNumber - b.matchNumber);

  return (
    <li
      className={`rounded-2xl border bg-zinc-950 p-4 transition ${
        picked ? "border-white" : "border-zinc-900"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            {rank !== null && (
              <span className="text-xs font-black text-zinc-600">#{rank}</span>
            )}
            <h3 className="text-xl font-black tracking-tight text-white">{team.teamNumber}</h3>
            {team.teamName && (
              <span className="truncate text-sm font-semibold text-zinc-400">{team.teamName}</span>
            )}
          </div>
          <p className="text-[11px] font-semibold text-zinc-500">
            {team.matches} match{team.matches === 1 ? "" : "es"}
            {team.topRole && ` · ${labelFor(ROLE_OPTIONS, team.topRole)}`}
            {team.pit && " · pit scouted"}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={picked}
          onClick={onTogglePick}
          className={`min-h-[44px] shrink-0 rounded-xl border px-4 text-xs font-black uppercase tracking-wider transition ${
            picked
              ? "border-white bg-white text-black"
              : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
          }`}
        >
          {picked ? "Picked" : "Pick"}
        </button>
      </div>

      {team.flags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {team.flags.map((flag) => (
            <span
              key={flag}
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                FLAG_META[flag].tone === "good"
                  ? "border-emerald-800 text-emerald-400"
                  : "border-red-900 text-red-400"
              }`}
            >
              {FLAG_META[flag].label}
            </span>
          ))}
        </div>
      )}

      {team.matches > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-3 border-t border-zinc-900 pt-3">
          <Stat
            label="Est. pts"
            value={formatNum(team.avgEstPoints)}
            sub={`best ${team.bestEstPoints}`}
          />
          <Stat
            label="Hive Tips"
            value={formatNum(team.avgHiveTips)}
            sub={`best ${team.bestHiveTips} · auto ${formatNum(team.avgAutoHiveTips)}`}
          />
          <Stat
            label="Launches"
            value={formatNum(team.avgLaunches)}
            sub={
              team.avgNectarShare === null
                ? undefined
                : `${formatPct(team.avgNectarShare)} Nectar`
            }
          />
          <Stat
            label="Swarm"
            value={`${formatNum(team.avgSwarm)}/${SWARM_MAX_PER_ROBOT}`}
            sub={`L ${formatPct(team.leaveRate)} · AP ${formatPct(team.autoParkRate)} · TP ${formatPct(team.teleopParkRate)}`}
          />
          <Stat
            label="Pollinator"
            value={`${formatPct(team.pollinator1Rate)} / ${formatPct(team.pollinator2Rate)}`}
            sub={team.allianceSamples ? `RP1 / RP2 · n=${team.allianceSamples}` : "no alliance data"}
          />
          <Stat
            label="Bottom Nectar"
            value={formatPct(team.bottomNectarRate)}
            sub="consistent"
          />
          <Stat
            label="Fouls"
            value={formatPct(team.foulRate)}
            sub={`${team.minorFouls} minor · ${team.majorFouls} major`}
          />
          <Stat
            label="Issues"
            value={formatPct(team.issueRate)}
            sub={issues || "clean"}
          />
          <Stat
            label="Accuracy"
            value={team.topAccuracy ? labelFor(ACCURACY_OPTIONS, team.topAccuracy) : "—"}
            sub={team.topDefense ? labelFor(DEFENSE_OPTIONS, team.topDefense) : undefined}
          />
        </div>
      )}

      {team.pit && (
        <p className="mt-3 rounded-xl border border-zinc-900 bg-black px-3 py-2 text-xs text-zinc-400">
          <span className="font-black uppercase tracking-wider text-zinc-500">Pit</span>{" "}
          Intake {labelFor(INTAKE_OPTIONS, team.pit.intake)} · Capacity {team.pit.capacity ?? "—"}
          {team.pit.zones.length > 0 &&
            ` · ${team.pit.zones.map((z) => labelFor(SCORING_ZONE_OPTIONS, z)).join(", ")}`}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-300 transition hover:text-white"
        >
          Matches
          <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={onShowNotes}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 text-xs font-bold text-zinc-300 transition hover:text-white"
        >
          <MessageSquareText className="h-4 w-4" />
          Notes
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 divide-y divide-zinc-900 rounded-xl border border-zinc-900">
          {sortedMatches.length === 0 && !team.pit && (
            <li className="px-3 py-3 text-xs text-zinc-500">No reports.</li>
          )}
          {sortedMatches.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-3 py-2">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${m.alliance === "red" ? "bg-red-500" : "bg-blue-500"}`}
                aria-label={`${m.alliance} alliance`}
              />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-black text-white">
                  Match {m.matchNumber}
                  <span className="ml-2 font-semibold text-zinc-400">
                    {estimatedPoints(m)} pts · {hiveTips(m)} tips · Swarm {swarmPoints(m)}
                    {m.endgame.penalty && m.endgame.penalty !== "none" && ` · ${m.endgame.penalty} foul`}
                  </span>
                </p>
                <p className="truncate text-[11px] text-zinc-600">{m.createdByEmail}</p>
              </div>
              {isSuperUser && (
                <DeleteButton
                  armed={armedKey === `match-${m.id}`}
                  label={`Delete match ${m.matchNumber} report`}
                  onClick={() => onDeleteMatch(m)}
                />
              )}
            </li>
          ))}
          {team.pit && (
            <li className="flex items-center gap-3 px-3 py-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-500" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-black text-white">Latest pit report</p>
                <p className="truncate text-[11px] text-zinc-600">{team.pit.createdByEmail}</p>
              </div>
              {isSuperUser && (
                <DeleteButton
                  armed={armedKey === `pit-${team.pit.id}`}
                  label="Delete pit report"
                  onClick={() => onDeletePit(team.pit!)}
                />
              )}
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

function DeleteButton({
  armed,
  label,
  onClick,
}: {
  armed: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={armed ? `${label}: tap again to confirm` : label}
      className={`flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl transition ${
        armed
          ? "bg-red-600 px-3 text-xs font-black text-white"
          : "w-11 text-zinc-600 hover:bg-red-950/40 hover:text-red-400"
      }`}
    >
      <Trash2 className="h-4 w-4" />
      {armed && "Tap to delete"}
    </button>
  );
}

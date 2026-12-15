// BIOBUZZ (FTC 2026–2027) scouting model, option lists and scoring helpers.
// Stored under the top-level `scouting/` path in Realtime Database; nothing here
// touches the task, attendance or project data.

export const SCOUTING_DB_ROOT = "scouting";
export const MATCH_REPORTS_PATH = `${SCOUTING_DB_ROOT}/matchReports`;
export const PIT_REPORTS_PATH = `${SCOUTING_DB_ROOT}/pitReports`;

// ---------- Game constants (Competition Manual point values) ----------
export const POINTS = {
  leave: 3,
  autoPark: 5,
  teleopPark: 5,
  hiveTip: 20,
  flowerPiece: 2,
  bottomNectar: 5,
  minorFoul: 5,
  majorFoul: 20,
} as const;

export const POLLINATOR_1_TIPS = 4;
export const POLLINATOR_2_TIPS = 7;
export const SWARM_RP_POINTS = 16;
/** Max Swarm points one robot can contribute: Leave + Auto Park + TeleOp Park. */
export const SWARM_MAX_PER_ROBOT = POINTS.leave + POINTS.autoPark + POINTS.teleopPark;

// ---------- Enumerations ----------
export type ScoutMode = "match" | "pit";
export type Alliance = "red" | "blue";
export type StartPosition = "perimeter" | "loadingZone";
export type IntakeCapability = "pollen" | "nectar" | "both";
export type ScoringZone = "hive" | "flowerHigh";
export type AutoPathing = "clean" | "interference" | "stalled";
export type Accuracy = "high" | "medium" | "low" | "na";
export type ShootingZone = "close" | "mid" | "long";
export type CycleSpeed = "fast" | "moderate" | "slow";
export type BottomNectar = "consistent" | "occasional" | "no";
export type TopNectarSteal = "steals" | "defends" | "no";
export type RobotIssue = "none" | "brownout" | "tipped" | "jam" | "disabled";
export type Penalty = "none" | "minor" | "major";
export type RoleTag = "hiveCycler" | "flowerCloser" | "hybrid" | "support";
export type DefenseRating = "strong" | "goodUnder" | "struggles" | "none";

export interface Option<T> {
  value: T;
  label: string;
  sub?: string;
}

export const ALLIANCE_OPTIONS: Option<Alliance>[] = [
  { value: "red", label: "Red" },
  { value: "blue", label: "Blue" },
];
export const START_POSITION_OPTIONS: Option<StartPosition>[] = [
  { value: "perimeter", label: "Perimeter Side" },
  { value: "loadingZone", label: "Loading Zone Side" },
];
export const PRELOAD_OPTIONS: Option<number>[] = [0, 1, 2, 3, 4].map((n) => ({
  value: n,
  label: String(n),
}));
export const INTAKE_OPTIONS: Option<IntakeCapability>[] = [
  { value: "pollen", label: "Pollen", sub: '2.8"' },
  { value: "nectar", label: "Nectar", sub: '3.6"' },
  { value: "both", label: "Both" },
];
export const CAPACITY_OPTIONS: Option<number>[] = [1, 2, 3, 4].map((n) => ({
  value: n,
  label: String(n),
}));
export const SCORING_ZONE_OPTIONS: Option<ScoringZone>[] = [
  { value: "hive", label: "Hive Launcher / Shooter" },
  { value: "flowerHigh", label: "Flower High Reach" },
];
export const AUTO_TIP_OPTIONS: Option<number>[] = [
  { value: 0, label: "0" },
  { value: 1, label: "1" },
  { value: 2, label: "2+" },
];
export const AUTO_PATHING_OPTIONS: Option<AutoPathing>[] = [
  { value: "clean", label: "Clean Routine" },
  { value: "interference", label: "Partner Interference / Pathing Conflict" },
  { value: "stalled", label: "Stalled / Missed Auto" },
];
export const ACCURACY_OPTIONS: Option<Accuracy>[] = [
  { value: "high", label: "High", sub: ">75%" },
  { value: "medium", label: "Medium", sub: "40–75%" },
  { value: "low", label: "Low", sub: "<40%" },
  { value: "na", label: "N/A" },
];
export const SHOOTING_ZONE_OPTIONS: Option<ShootingZone>[] = [
  { value: "close", label: "Close" },
  { value: "mid", label: "Mid" },
  { value: "long", label: "Long / Anywhere" },
];
export const CYCLE_SPEED_OPTIONS: Option<CycleSpeed>[] = [
  { value: "fast", label: "Fast", sub: "<5–8s" },
  { value: "moderate", label: "Moderate", sub: "8–15s" },
  { value: "slow", label: "Slow", sub: ">15s" },
];
export const BOTTOM_NECTAR_OPTIONS: Option<BottomNectar>[] = [
  { value: "consistent", label: "Yes / Consistent" },
  { value: "occasional", label: "Occasional" },
  { value: "no", label: "No / Doesn't Play Flowers" },
];
export const TOP_NECTAR_OPTIONS: Option<TopNectarSteal>[] = [
  { value: "steals", label: "Yes / Steals Late" },
  { value: "defends", label: "Defends / Scores Own" },
  { value: "no", label: "No" },
];
export const ISSUE_OPTIONS: Option<RobotIssue>[] = [
  { value: "none", label: "None / Clean" },
  { value: "brownout", label: "Brownout / Comms Drop" },
  { value: "tipped", label: "Tipped / High-Centered" },
  { value: "jam", label: "Intake / Shooter Jam" },
  { value: "disabled", label: "Disabled / Dead" },
];
export const PENALTY_OPTIONS: Option<Penalty>[] = [
  { value: "none", label: "None" },
  { value: "minor", label: "Minor Foul", sub: "+5 opp" },
  { value: "major", label: "Major Foul", sub: "+20 opp, e.g. early Nectar" },
];
export const ROLE_OPTIONS: Option<RoleTag>[] = [
  { value: "hiveCycler", label: "Pure Hive Cycler" },
  { value: "flowerCloser", label: "Flower Closer" },
  { value: "hybrid", label: "Hybrid Hive/Flower" },
  { value: "support", label: "Defense / Support" },
];
export const DEFENSE_OPTIONS: Option<DefenseRating>[] = [
  { value: "strong", label: "Strong Defender" },
  { value: "goodUnder", label: "Good Under Defense" },
  { value: "struggles", label: "Struggles Under Defense" },
  { value: "none", label: "No Defense" },
];

export const labelFor = <T,>(options: Option<T>[], value: T | null | undefined) =>
  options.find((option) => option.value === value)?.label ?? "—";

// ---------- Records ----------
export interface LaunchCounts {
  pollen: number;
  nectar: number;
}

export interface MatchReportInput {
  /** Filled automatically from the imported match schedule; empty if none. */
  eventName: string;
  matchNumber: number;
  teamNumber: number;
  teamName: string;
  alliance: Alliance;
  startPosition: StartPosition | null;
  preloadedPollen: number;
  auto: {
    leave: boolean;
    park: boolean;
    hiveLaunches: LaunchCounts;
    /** 0, 1 or 2 (2 means "2+"). */
    hiveTips: number;
    pathing: AutoPathing | null;
    notes: string;
  };
  teleop: {
    hiveLaunches: LaunchCounts;
    hiveTipsContributed: number;
    accuracy: Accuracy | null;
    zone: ShootingZone | null;
    cycleSpeed: CycleSpeed | null;
    bottomNectar: BottomNectar | null;
    topNectarSteal: TopNectarSteal | null;
    notes: string;
  };
  endgame: {
    park: boolean;
    issues: RobotIssue[];
    penalty: Penalty | null;
    role: RoleTag | null;
    defense: DefenseRating | null;
    notes: string;
  };
  /** Alliance-wide Hive Tips at match end, used for Pollinator RP rates. */
  allianceHiveTips: number | null;
}

export interface MatchReport extends MatchReportInput {
  id: string;
  createdAt: number;
  createdByUid: string;
  createdByEmail: string;
}

export interface PitReportInput {
  /** Filled automatically from the imported match schedule; empty if none. */
  eventName: string;
  teamNumber: number;
  teamName: string;
  intake: IntakeCapability | null;
  capacity: number | null;
  zones: ScoringZone[];
  buildNotes: string;
}

export interface PitReport extends PitReportInput {
  id: string;
  createdAt: number;
  createdByUid: string;
  createdByEmail: string;
}

// Realtime Database drops nulls and empty arrays, so rebuild defaults on read.
const num = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const str = (value: unknown) => (typeof value === "string" ? value : "");
const orNull = <T,>(value: unknown) => (value === undefined ? null : (value as T));
const arr = <T,>(value: unknown): T[] =>
  Array.isArray(value)
    ? (value as T[])
    : value && typeof value === "object"
      ? (Object.values(value) as T[])
      : [];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeMatchReport(id: string, raw: any): MatchReport {
  const auto = raw?.auto ?? {};
  const teleop = raw?.teleop ?? {};
  const endgame = raw?.endgame ?? {};
  return {
    id,
    eventName: str(raw?.eventName ?? raw?.eventCode),
    matchNumber: num(raw?.matchNumber),
    teamNumber: num(raw?.teamNumber),
    teamName: str(raw?.teamName),
    alliance: raw?.alliance === "blue" ? "blue" : "red",
    startPosition: orNull(raw?.startPosition),
    preloadedPollen: num(raw?.preloadedPollen),
    auto: {
      leave: Boolean(auto.leave),
      park: Boolean(auto.park),
      hiveLaunches: {
        pollen: num(auto.hiveLaunches?.pollen),
        nectar: num(auto.hiveLaunches?.nectar),
      },
      hiveTips: num(auto.hiveTips),
      pathing: orNull(auto.pathing),
      notes: str(auto.notes),
    },
    teleop: {
      hiveLaunches: {
        pollen: num(teleop.hiveLaunches?.pollen),
        nectar: num(teleop.hiveLaunches?.nectar),
      },
      hiveTipsContributed: num(teleop.hiveTipsContributed),
      accuracy: orNull(teleop.accuracy),
      zone: orNull(teleop.zone),
      cycleSpeed: orNull(teleop.cycleSpeed),
      bottomNectar: orNull(teleop.bottomNectar),
      topNectarSteal: orNull(teleop.topNectarSteal),
      notes: str(teleop.notes),
    },
    endgame: {
      park: Boolean(endgame.park),
      issues: arr<RobotIssue>(endgame.issues),
      penalty: orNull(endgame.penalty),
      role: orNull(endgame.role),
      defense: orNull(endgame.defense),
      notes: str(endgame.notes),
    },
    allianceHiveTips:
      typeof raw?.allianceHiveTips === "number" ? raw.allianceHiveTips : null,
    createdAt: num(raw?.createdAt),
    createdByUid: str(raw?.createdByUid),
    createdByEmail: str(raw?.createdByEmail),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizePitReport(id: string, raw: any): PitReport {
  return {
    id,
    eventName: str(raw?.eventName ?? raw?.eventCode),
    teamNumber: num(raw?.teamNumber),
    teamName: str(raw?.teamName),
    intake: orNull(raw?.intake),
    capacity: typeof raw?.capacity === "number" ? raw.capacity : null,
    zones: arr<ScoringZone>(raw?.zones),
    buildNotes: str(raw?.buildNotes),
    createdAt: num(raw?.createdAt),
    createdByUid: str(raw?.createdByUid),
    createdByEmail: str(raw?.createdByEmail),
  };
}

// ---------- Per-match scoring ----------
type ScoreInput = Pick<MatchReportInput, "auto" | "teleop" | "endgame">;

export const swarmPoints = (r: ScoreInput) =>
  (r.auto.leave ? POINTS.leave : 0) +
  (r.auto.park ? POINTS.autoPark : 0) +
  (r.endgame.park ? POINTS.teleopPark : 0);

export const hiveTips = (r: ScoreInput) => r.auto.hiveTips + r.teleop.hiveTipsContributed;

export const totalLaunches = (r: ScoreInput) =>
  r.auto.hiveLaunches.pollen +
  r.auto.hiveLaunches.nectar +
  r.teleop.hiveLaunches.pollen +
  r.teleop.hiveLaunches.nectar;

/** Robot-attributable points: Swarm + Hive Tips. Flower points are alliance-owned and excluded. */
export const estimatedPoints = (r: ScoreInput) =>
  swarmPoints(r) + hiveTips(r) * POINTS.hiveTip;

export const foulPointsGiven = (r: ScoreInput) =>
  r.endgame.penalty === "major"
    ? POINTS.majorFoul
    : r.endgame.penalty === "minor"
      ? POINTS.minorFoul
      : 0;

export const hasIssue = (r: ScoreInput) => r.endgame.issues.some((i) => i !== "none");

// ---------- Team aggregation ----------
export interface TeamSummary {
  teamNumber: number;
  teamName: string;
  matches: number;
  pit: PitReport | null;
  avgEstPoints: number;
  bestEstPoints: number;
  avgHiveTips: number;
  bestHiveTips: number;
  avgAutoHiveTips: number;
  avgLaunches: number;
  avgNectarShare: number | null;
  avgSwarm: number;
  leaveRate: number;
  autoParkRate: number;
  teleopParkRate: number;
  allianceSamples: number;
  pollinator1Rate: number | null;
  pollinator2Rate: number | null;
  bottomNectarRate: number | null;
  foulRate: number;
  majorFouls: number;
  minorFouls: number;
  avgFoulPointsGiven: number;
  issueRate: number;
  disabledCount: number;
  issueCounts: Partial<Record<RobotIssue, number>>;
  topRole: RoleTag | null;
  topDefense: DefenseRating | null;
  topAccuracy: Accuracy | null;
  flags: TeamFlag[];
  lastSeen: number;
}

export type TeamFlag = "swarmReady" | "hiveThreat" | "foulRisk" | "unreliable" | "flowerCloser";

export const FLAG_META: Record<TeamFlag, { label: string; tone: "good" | "bad" }> = {
  swarmReady: { label: "Swarm-ready", tone: "good" },
  hiveThreat: { label: "Hive threat", tone: "good" },
  flowerCloser: { label: "Bottom Nectar", tone: "good" },
  foulRisk: { label: "Foul risk", tone: "bad" },
  unreliable: { label: "Reliability", tone: "bad" },
};

const avg = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
const rate = (values: boolean[]) =>
  values.length === 0 ? 0 : values.filter(Boolean).length / values.length;
const mode = <T,>(values: (T | null)[]): T | null => {
  const counts = new Map<T, number>();
  for (const v of values) if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T | null = null;
  let bestCount = 0;
  counts.forEach((count, key) => {
    if (count > bestCount) {
      best = key;
      bestCount = count;
    }
  });
  return best;
};

export function summarizeTeams(matches: MatchReport[], pits: PitReport[]): TeamSummary[] {
  const byTeam = new Map<number, { matches: MatchReport[]; pits: PitReport[] }>();
  const bucket = (team: number) => {
    if (!byTeam.has(team)) byTeam.set(team, { matches: [], pits: [] });
    return byTeam.get(team)!;
  };
  matches.forEach((m) => bucket(m.teamNumber).matches.push(m));
  pits.forEach((p) => bucket(p.teamNumber).pits.push(p));

  const summaries: TeamSummary[] = [];
  byTeam.forEach((group, teamNumber) => {
    const ms = group.matches;
    const pit = [...group.pits].sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
    const named = [...ms, ...group.pits]
      .filter((r) => r.teamName)
      .sort((a, b) => b.createdAt - a.createdAt)[0];

    const est = ms.map(estimatedPoints);
    const tips = ms.map(hiveTips);
    const withAlliance = ms.filter((m) => m.allianceHiveTips !== null);
    const nectar = ms.reduce(
      (n, m) => n + m.auto.hiveLaunches.nectar + m.teleop.hiveLaunches.nectar,
      0,
    );
    const launches = ms.reduce((n, m) => n + totalLaunches(m), 0);
    const flowerRated = ms.filter((m) => m.teleop.bottomNectar !== null);
    const issueCounts: Partial<Record<RobotIssue, number>> = {};
    ms.forEach((m) =>
      m.endgame.issues
        .filter((i) => i !== "none")
        .forEach((i) => (issueCounts[i] = (issueCounts[i] ?? 0) + 1)),
    );

    const summary: TeamSummary = {
      teamNumber,
      teamName: named?.teamName ?? "",
      matches: ms.length,
      pit,
      avgEstPoints: avg(est),
      bestEstPoints: est.length ? Math.max(...est) : 0,
      avgHiveTips: avg(tips),
      bestHiveTips: tips.length ? Math.max(...tips) : 0,
      avgAutoHiveTips: avg(ms.map((m) => m.auto.hiveTips)),
      avgLaunches: avg(ms.map(totalLaunches)),
      avgNectarShare: launches > 0 ? nectar / launches : null,
      avgSwarm: avg(ms.map(swarmPoints)),
      leaveRate: rate(ms.map((m) => m.auto.leave)),
      autoParkRate: rate(ms.map((m) => m.auto.park)),
      teleopParkRate: rate(ms.map((m) => m.endgame.park)),
      allianceSamples: withAlliance.length,
      pollinator1Rate: withAlliance.length
        ? rate(withAlliance.map((m) => (m.allianceHiveTips ?? 0) >= POLLINATOR_1_TIPS))
        : null,
      pollinator2Rate: withAlliance.length
        ? rate(withAlliance.map((m) => (m.allianceHiveTips ?? 0) >= POLLINATOR_2_TIPS))
        : null,
      bottomNectarRate: flowerRated.length
        ? rate(flowerRated.map((m) => m.teleop.bottomNectar === "consistent"))
        : null,
      foulRate: rate(ms.map((m) => m.endgame.penalty === "minor" || m.endgame.penalty === "major")),
      majorFouls: ms.filter((m) => m.endgame.penalty === "major").length,
      minorFouls: ms.filter((m) => m.endgame.penalty === "minor").length,
      avgFoulPointsGiven: avg(ms.map(foulPointsGiven)),
      issueRate: rate(ms.map(hasIssue)),
      disabledCount: issueCounts.disabled ?? 0,
      issueCounts,
      topRole: mode(ms.map((m) => m.endgame.role)),
      topDefense: mode(ms.map((m) => m.endgame.defense)),
      topAccuracy: mode(ms.map((m) => m.teleop.accuracy)),
      flags: [],
      lastSeen: Math.max(0, ...ms.map((m) => m.createdAt), ...group.pits.map((p) => p.createdAt)),
    };

    if (ms.length > 0) {
      // Two robots each averaging 8+ clear the 16-pt Swarm threshold together.
      if (summary.avgSwarm >= SWARM_RP_POINTS / 2) summary.flags.push("swarmReady");
      if (summary.avgHiveTips >= 2) summary.flags.push("hiveThreat");
      if ((summary.bottomNectarRate ?? 0) >= 0.5) summary.flags.push("flowerCloser");
      if (summary.majorFouls > 0 || summary.foulRate >= 0.34) summary.flags.push("foulRisk");
      if (summary.disabledCount > 0 || summary.issueRate >= 0.34) summary.flags.push("unreliable");
    }
    summaries.push(summary);
  });

  return summaries;
}

// ---------- Alliance projection ----------
export interface AllianceProjection {
  swarm: number;
  hiveTips: number;
  estPoints: number;
  swarmRp: boolean;
  pollinator1: boolean;
  pollinator2: boolean;
}

export function projectAlliance(teams: TeamSummary[]): AllianceProjection {
  const swarm = teams.reduce((n, t) => n + t.avgSwarm, 0);
  const tips = teams.reduce((n, t) => n + t.avgHiveTips, 0);
  return {
    swarm,
    hiveTips: tips,
    estPoints: teams.reduce((n, t) => n + t.avgEstPoints, 0),
    swarmRp: swarm >= SWARM_RP_POINTS,
    pollinator1: tips >= POLLINATOR_1_TIPS,
    pollinator2: tips >= POLLINATOR_2_TIPS,
  };
}

// ---------- Notes feed ----------
export type NoteSection = "pit" | "auto" | "teleop" | "endgame";

export const NOTE_SECTION_LABELS: Record<NoteSection, string> = {
  pit: "Pit / Build",
  auto: "Auto",
  teleop: "TeleOp & Last 60s",
  endgame: "Strengths & Synergy",
};

export interface ScoutNote {
  key: string;
  reportId: string;
  kind: ScoutMode;
  section: NoteSection;
  teamNumber: number;
  teamName: string;
  /** Filled automatically from the imported match schedule; empty if none. */
  eventName: string;
  matchNumber: number | null;
  text: string;
  createdAt: number;
  createdByEmail: string;
}

export function collectNotes(matches: MatchReport[], pits: PitReport[]): ScoutNote[] {
  const notes: ScoutNote[] = [];
  for (const m of matches) {
    (
      [
        ["auto", m.auto.notes],
        ["teleop", m.teleop.notes],
        ["endgame", m.endgame.notes],
      ] as const
    ).forEach(([section, text]) => {
      if (!text.trim()) return;
      notes.push({
        key: `${m.id}-${section}`,
        reportId: m.id,
        kind: "match",
        section,
        teamNumber: m.teamNumber,
        teamName: m.teamName,
        eventName: m.eventName,
        matchNumber: m.matchNumber,
        text,
        createdAt: m.createdAt,
        createdByEmail: m.createdByEmail,
      });
    });
  }
  for (const p of pits) {
    if (!p.buildNotes.trim()) continue;
    notes.push({
      key: `${p.id}-pit`,
      reportId: p.id,
      kind: "pit",
      section: "pit",
      teamNumber: p.teamNumber,
      teamName: p.teamName,
      eventName: p.eventName,
      matchNumber: null,
      text: p.buildNotes,
      createdAt: p.createdAt,
      createdByEmail: p.createdByEmail,
    });
  }
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export const formatPct = (value: number | null) =>
  value === null ? "—" : `${Math.round(value * 100)}%`;
export const formatNum = (value: number, digits = 1) =>
  Number.isInteger(value) ? String(value) : value.toFixed(digits);

// ---------- Match schedule (pasted from FTC Events) ----------
export const SCHEDULE_PATH = `${SCOUTING_DB_ROOT}/schedule`;

export interface ScheduleTeam {
  teamNumber: number;
  teamName: string;
}

export interface ScheduledMatch {
  matchNumber: number;
  time: string;
  /** Red alliance is listed first on FTC Events, then Blue. */
  red: ScheduleTeam[];
  blue: ScheduleTeam[];
}

export interface MatchSchedule {
  eventName: string;
  matches: ScheduledMatch[];
  importedAt: number;
  importedByEmail: string;
}

/** Driver-station slots a scouter can stay assigned to across matches. */
export const STATIONS = [
  { label: "Red 1", alliance: "red", index: 0 },
  { label: "Red 2", alliance: "red", index: 1 },
  { label: "Blue 1", alliance: "blue", index: 0 },
  { label: "Blue 2", alliance: "blue", index: 1 },
] as const;

export const teamAtStation = (match: ScheduledMatch, station: number) => {
  const slot = STATIONS[station];
  if (!slot) return null;
  return (slot.alliance === "red" ? match.red : match.blue)[slot.index] ?? null;
};

const QUAL_RE = /^(?:qualification|qual|q)\s*#?\s*(\d+)$/i;
const TIME_RE = /\d{1,2}:\d{2}\s*(?:AM|PM)?/i;
const TEAM_ONLY_RE = /^(\d{1,6})\*?$/;
const TEAM_WITH_NAME_RE = /^(\d{1,6})\*?\s+(.+)$/;

/**
 * Parses the Qualification Matches page from ftc-events.firstinspires.org, copied as
 * plain text (Ctrl+A, Ctrl+C). Each match is "Qualification N", a time line, then four
 * team-number / team-name pairs (Red, Red, Blue, Blue), then the two scores, which are ignored.
 */
export function parseSchedule(text: string): { eventName: string; matches: ScheduledMatch[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let eventName = "";
  const headerIdx = lines.findIndex((l) => /^qualification matches$/i.test(l));
  if (headerIdx >= 0 && lines[headerIdx + 1] && !QUAL_RE.test(lines[headerIdx + 1])) {
    eventName = lines[headerIdx + 1];
  }

  const byNumber = new Map<number, ScheduledMatch>();
  for (let i = 0; i < lines.length; i++) {
    const head = QUAL_RE.exec(lines[i]);
    if (!head) continue;
    const matchNumber = Number(head[1]);
    let j = i + 1;
    let time = "";
    if (lines[j] && TIME_RE.test(lines[j]) && !TEAM_ONLY_RE.test(lines[j])) {
      time = (TIME_RE.exec(lines[j])?.[0] ?? "").toUpperCase();
      j++;
    }
    const teams: ScheduleTeam[] = [];
    while (teams.length < 4 && j < lines.length && !QUAL_RE.test(lines[j])) {
      const only = TEAM_ONLY_RE.exec(lines[j]);
      const named = TEAM_WITH_NAME_RE.exec(lines[j]);
      if (only) {
        const next = lines[j + 1];
        const nextIsName = next !== undefined && !TEAM_ONLY_RE.test(next) && !QUAL_RE.test(next);
        teams.push({ teamNumber: Number(only[1]), teamName: nextIsName ? next : "" });
        j += nextIsName ? 2 : 1;
      } else if (named) {
        teams.push({ teamNumber: Number(named[1]), teamName: named[2] });
        j++;
      } else {
        j++;
      }
    }
    if (teams.length === 4) {
      byNumber.set(matchNumber, {
        matchNumber,
        time,
        red: teams.slice(0, 2),
        blue: teams.slice(2, 4),
      });
    }
    i = j - 1;
  }

  return {
    eventName,
    matches: [...byNumber.values()].sort((a, b) => a.matchNumber - b.matchNumber),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeSchedule(raw: any): MatchSchedule | null {
  if (!raw || typeof raw !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const teamList = (value: any): ScheduleTeam[] =>
    arr<ScheduleTeam>(value).map((t) => ({ teamNumber: num(t?.teamNumber), teamName: str(t?.teamName) }));
  const matches = arr<ScheduledMatch>(raw.matches)
    .map((m) => ({
      matchNumber: num(m?.matchNumber),
      time: str(m?.time),
      red: teamList(m?.red),
      blue: teamList(m?.blue),
    }))
    .filter((m) => m.matchNumber > 0)
    .sort((a, b) => a.matchNumber - b.matchNumber);
  if (matches.length === 0) return null;
  return {
    eventName: str(raw.eventName),
    matches,
    importedAt: num(raw.importedAt),
    importedByEmail: str(raw.importedByEmail),
  };
}

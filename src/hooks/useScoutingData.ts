"use client";

import { useCallback, useEffect, useState } from "react";
import { User } from "firebase/auth";
import { onValue, push, ref, remove, set } from "firebase/database";
import { database } from "../lib/firebase";
import {
  MATCH_REPORTS_PATH,
  MatchReport,
  MatchSchedule,
  SCHEDULE_PATH,
  ScheduledMatch,
  normalizeSchedule,
  MatchReportInput,
  PIT_REPORTS_PATH,
  PitReport,
  PitReportInput,
  normalizeMatchReport,
  normalizePitReport,
} from "../lib/scouting";

export function useScoutingData(user: User | null, isSuperUser: boolean) {
  const [matchReports, setMatchReports] = useState<MatchReport[]>([]);
  const [pitReports, setPitReports] = useState<PitReport[]>([]);
  const [matchLoaded, setMatchLoaded] = useState(false);
  const [pitLoaded, setPitLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<MatchSchedule | null>(null);

  useEffect(() => {
    if (!user) return;
    const onError = (error: Error) => {
      console.error("Scouting subscription failed:", error);
      setLoadError(
        "Couldn't read scouting data. Check that the database rules allow the scouting/ path.",
      );
      setMatchLoaded(true);
      setPitLoaded(true);
    };

    const unsubMatches = onValue(
      ref(database, MATCH_REPORTS_PATH),
      (snapshot) => {
        const raw = (snapshot.val() ?? {}) as Record<string, unknown>;
        setMatchReports(
          Object.entries(raw)
            .map(([id, value]) => normalizeMatchReport(id, value))
            .sort((a, b) => b.createdAt - a.createdAt),
        );
        setMatchLoaded(true);
      },
      onError,
    );
    const unsubPits = onValue(
      ref(database, PIT_REPORTS_PATH),
      (snapshot) => {
        const raw = (snapshot.val() ?? {}) as Record<string, unknown>;
        setPitReports(
          Object.entries(raw)
            .map(([id, value]) => normalizePitReport(id, value))
            .sort((a, b) => b.createdAt - a.createdAt),
        );
        setPitLoaded(true);
      },
      onError,
    );

    const unsubSchedule = onValue(
      ref(database, SCHEDULE_PATH),
      (snapshot) => setSchedule(normalizeSchedule(snapshot.val())),
      onError,
    );

    return () => {
      unsubMatches();
      unsubPits();
      unsubSchedule();
    };
  }, [user]);

  const writeLogEntry = useCallback(
    async (actionType: string, details: string) => {
      try {
        await set(push(ref(database, "logs")), {
          timestamp: Date.now(),
          userEmail: user?.email || "unknown@team.com",
          actionType,
          details,
        });
      } catch (error) {
        // A failed log write should never lose a scouting report.
        console.error("Failed to write scouting log entry:", error);
      }
    },
    [user],
  );

  const stamp = () => ({
    createdAt: Date.now(),
    createdByUid: user?.uid || "unknown",
    createdByEmail: user?.email || "unknown@team.com",
  });

  const addMatchReport = async (input: MatchReportInput) => {
    await set(push(ref(database, MATCH_REPORTS_PATH)), { ...input, ...stamp() });
    await writeLogEntry(
      "CREATE_SCOUT_REPORT",
      `Scouted team ${input.teamNumber} in match ${input.matchNumber} (${input.alliance})`,
    );
  };

  const addPitReport = async (input: PitReportInput) => {
    await set(push(ref(database, PIT_REPORTS_PATH)), { ...input, ...stamp() });
    await writeLogEntry(
      "CREATE_SCOUT_REPORT",
      `Pit scouted team ${input.teamNumber}`,
    );
  };

  const saveSchedule = async (eventName: string, matches: ScheduledMatch[]) => {
    await set(ref(database, SCHEDULE_PATH), {
      eventName,
      matches,
      importedAt: Date.now(),
      importedByEmail: user?.email || "unknown@team.com",
    });
    await writeLogEntry(
      "IMPORT_SCOUT_SCHEDULE",
      `Imported ${matches.length}-match schedule${eventName ? ` for ${eventName}` : ""}`,
    );
  };

  const clearSchedule = async () => {
    await remove(ref(database, SCHEDULE_PATH));
    await writeLogEntry("CLEAR_SCOUT_SCHEDULE", "Cleared the scouting match schedule");
  };

  const deleteMatchReport = async (report: MatchReport) => {
    if (!isSuperUser) throw new Error("Only superusers can delete scouting reports.");
    await remove(ref(database, `${MATCH_REPORTS_PATH}/${report.id}`));
    await writeLogEntry(
      "DELETE_SCOUT_REPORT",
      `Deleted scouting report for team ${report.teamNumber}, match ${report.matchNumber}`,
    );
  };

  const deletePitReport = async (report: PitReport) => {
    if (!isSuperUser) throw new Error("Only superusers can delete scouting reports.");
    await remove(ref(database, `${PIT_REPORTS_PATH}/${report.id}`));
    await writeLogEntry(
      "DELETE_SCOUT_REPORT",
      `Deleted pit report for team ${report.teamNumber}`,
    );
  };

  return {
    matchReports,
    pitReports,
    loading: user ? !(matchLoaded && pitLoaded) : false,
    loadError,
    schedule,
    saveSchedule,
    clearSchedule,
    addMatchReport,
    addPitReport,
    deleteMatchReport,
    deletePitReport,
  };
}

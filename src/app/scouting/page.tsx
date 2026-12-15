"use client";

import { useState } from "react";
import { signOut } from "firebase/auth";
import { BarChart3, ClipboardPen } from "lucide-react";
import { useAuth } from "../../lib/AuthContext";
import { auth } from "../../lib/firebase";
import Header from "../../components/Header";
import ScoutingForm from "../../components/scouting/ScoutingForm";
import ScoutingSummary from "../../components/scouting/ScoutingSummary";
import { useScoutingData } from "../../hooks/useScoutingData";

type ScoutingView = "scout" | "summary";

export default function ScoutingPage() {
  const { user, loading, isSuperUser } = useAuth();
  const [view, setView] = useState<ScoutingView>("scout");
  const {
    matchReports,
    pitReports,
    loading: dataLoading,
    loadError,
    schedule,
    saveSchedule,
    clearSchedule,
    addMatchReport,
    addPitReport,
    deleteMatchReport,
    deletePitReport,
  } = useScoutingData(user, isSuperUser);

  const handleSignOut = () => signOut(auth);

  if (loading || !user) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black text-zinc-500 font-sans">
        <span className="text-xs uppercase tracking-widest animate-pulse">
          Connecting to Beaver Scouting...
        </span>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-black text-white flex flex-col font-sans select-none ${
        view === "scout" ? "pb-44" : "pb-20"
      }`}
    >
      <Header user={user} isSuperUser={isSuperUser} onSignOut={handleSignOut} />

      <div className="mx-auto mb-4 w-full max-w-6xl px-4 md:px-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">
              FTC 2026–27 · BIOBUZZ
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-white">Scouting</h1>
          </div>
          <div
            role="tablist"
            aria-label="Scouting view"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-zinc-800 bg-zinc-950 p-1 sm:w-80"
          >
            {(
              [
                ["scout", "Scout", ClipboardPen],
                ["summary", "Summary", BarChart3],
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
                {value === "summary" && matchReports.length > 0 && (
                  <span
                    className={`rounded-md px-1.5 text-[10px] ${
                      view === value ? "bg-black/10" : "bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {matchReports.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        {loadError && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm font-semibold text-red-300"
          >
            {loadError}
          </p>
        )}
      </div>

      {/* Kept mounted while viewing the summary so in-progress entries survive tab switches. */}
      <div hidden={view !== "scout"}>
        <ScoutingForm
          matchReports={matchReports}
          pitReports={pitReports}
          schedule={schedule}
          onSubmitMatch={addMatchReport}
          onSubmitPit={addPitReport}
          onSaveSchedule={saveSchedule}
          onClearSchedule={clearSchedule}
        />
      </div>

      {view === "scout" ? null : dataLoading ? (
        <p className="py-16 text-center text-xs uppercase tracking-widest text-zinc-500 animate-pulse">
          Loading scouting data...
        </p>
      ) : (
        <ScoutingSummary
          matchReports={matchReports}
          pitReports={pitReports}
          isSuperUser={isSuperUser}
          onDeleteMatch={deleteMatchReport}
          onDeletePit={deletePitReport}
        />
      )}
    </div>
  );
}

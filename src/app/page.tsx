"use client";

import { useState } from "react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../lib/firebase";
import { useAuth } from "../lib/AuthContext";
import { ShieldCheck } from "lucide-react";

export default function LandingPage() {
  const { loading } = useAuth();
  const [error, setError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setError("");
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message || "Google authentication failed.");
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black text-zinc-500 font-sans">
        <span className="text-xs uppercase tracking-widest animate-pulse">
          Loading Scouting...
        </span>
      </div>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-black px-6 py-12 select-none">
      {/* Symmetrical Ambient Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-zinc-900/20 rounded-full blur-[130px] pointer-events-none" />

      {/* Symmetrical Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#08080a_1px,transparent_1px),linear-gradient(to_bottom,#08080a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-80 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-8 my-auto flex flex-col items-center">
        {/* Wordmark Logo Area */}
        <div className="text-center select-none">
          <h1 className="text-5xl sm:text-6xl font-black tracking-tighter text-white leading-none font-sans">
            Beaver Scouting
          </h1>
          <p className="text-xs text-zinc-500 font-sans mt-3 font-medium">
            Match &amp; pit scouting for the BeaverBots.
          </p>
        </div>

        {/* Authentication Card Panel */}
        <div className="w-full bg-zinc-950/60 border border-zinc-900 rounded-2xl shadow-2xl p-6 md:p-8 backdrop-blur-md space-y-5">
          {error && (
            <p className="text-xs font-bold text-red-500 text-center font-sans bg-red-950/30 border border-red-900/40 p-2.5 rounded-xl">
              {error}
            </p>
          )}

          {/* Google Single Sign-On Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={authLoading}
            className="w-full bg-white hover:bg-zinc-200 text-black font-bold py-3.5 px-4 rounded-xl text-xs tracking-wider flex items-center justify-center gap-3 transition duration-200 font-sans cursor-pointer shadow-lg disabled:opacity-50"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="currentColor"
              width="16"
              height="16"
            >
              <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.137 4.114-3.483 0-6.312-2.829-6.312-6.312s2.829-6.312 6.312-6.312c1.624 0 3.098.618 4.225 1.624l3.12-3.12C19.344 2.54 15.992 1.15 12.24 1.15 6.25 1.15 1.39 6.01 1.39 12s4.86 10.85 10.85 10.85c5.96 0 10.51-4.225 10.51-10.51 0-.648-.06-1.3-.17-1.926l-9.34.001z" />
            </svg>
            <span className="font-extrabold uppercase tracking-wider text-[11px]">
              {authLoading ? "Signing In..." : "Continue with Google"}
            </span>
          </button>
        </div>

        {/* Footer Security Notice */}
        <div className="flex flex-col items-center gap-1.5 text-center text-zinc-600 font-sans select-none">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-zinc-500" />
            <span className="text-xs font-bold tracking-wide uppercase">
              Verified members only
            </span>
          </div>
          <p className="text-[10px] text-zinc-650 font-medium">
            For Beaverbots internal use only.
          </p>
        </div>
      </div>
    </main>
  );
}

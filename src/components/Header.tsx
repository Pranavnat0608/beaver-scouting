"use client";

import React from "react";
import Link from "next/link";
import { Binoculars, LogOut } from "lucide-react";
import { User } from "firebase/auth";

interface HeaderProps {
  user: User | null;
  isSuperUser?: boolean;
  onSignOut: () => void;
}

export default function Header({ user, onSignOut }: HeaderProps) {
  if (!user) return null;

  return (
    <header className="relative z-30 mx-auto mb-2 mt-4 flex w-full max-w-6xl items-center justify-between border-b border-zinc-900 bg-black px-4 py-4 md:mb-3 md:mt-8 md:px-0">
      {/* Brand Wordmark */}
      <Link
        href="/scouting"
        className="flex min-w-0 select-none items-center gap-2.5 font-sans text-xl font-black tracking-tight text-white transition-colors hover:text-zinc-200 sm:text-2xl md:text-3xl"
      >
        <Binoculars className="h-5 w-5 shrink-0 md:h-6 md:w-6" />
        <span className="truncate">Beaver Scouting</span>
      </Link>

      {/* Account Profile / Logout session controls */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden flex-col text-right lg:flex">
          <span className="select-none font-sans text-xs font-medium text-zinc-500">
            {user.email}
          </span>
        </div>

        <button
          onClick={onSignOut}
          aria-label="Sign out"
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-850 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-400 transition-all hover:bg-zinc-850 hover:text-white"
        >
          <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          <span className="hidden font-sans sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}

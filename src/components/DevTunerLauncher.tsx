'use client';

import React from 'react';

export default function DevTunerLauncher() {
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <a
      href="/theme-personalize"
      target="_blank"
      rel="noopener noreferrer"
      title="Open Theme Personalize & Tuner (Dev Mode Only)"
      className="fixed bottom-6 left-6 z-50 flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white bg-slate-900/90 border border-[var(--border-accent)] rounded-full shadow-lg backdrop-blur-md transition-all hover:bg-slate-800 hover:border-[var(--color-accent)] hover:scale-105 active:scale-95"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 text-[var(--color-accent)] animate-pulse"
      >
        <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
        <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
        <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
        <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
      </svg>
      <span>Theme Tuner</span>
    </a>
  );
}

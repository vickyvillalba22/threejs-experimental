"use client";

import { useEffect, useState } from "react";
import {
  getDemoSoundEnabled,
  setDemoSoundEnabled,
  subscribeToDemoSoundState,
} from "@/components/audio/DemoSoundEffects";

export default function DemoSoundToggle({ alignWithHomeButton = false }) {
  const [isEnabled, setIsEnabled] = useState(getDemoSoundEnabled());
  const positionClass = alignWithHomeButton
    ? "right-20 sm:right-20"
    : "right-4 sm:right-6";

  useEffect(() => {
    return subscribeToDemoSoundState(setIsEnabled);
  }, []);

  function handleToggle() {
    setDemoSoundEnabled(!isEnabled);
  }

  return (
    <button
      type="button"
      className={`fixed bottom-4 ${positionClass} z-[110] flex size-11 items-center justify-center rounded-full border border-app-border bg-black/70 text-app-text shadow-[0_0_24px_rgba(0,0,0,0.3)] backdrop-blur-sm transition-colors hover:border-app-accent hover:text-app-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-app-accent sm:bottom-6`}
      onClick={handleToggle}
      aria-label={isEnabled ? "Silenciar sonido" : "Activar sonido"}
      aria-pressed={!isEnabled}
      title={isEnabled ? "Silenciar sonido" : "Activar sonido"}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="size-5"
      >
        <path d="M4 10v4h3l4 3V7L7 10H4Z" strokeLinejoin="round" />
        {isEnabled ? (
          <>
            <path d="M15 9.5a4 4 0 0 1 0 5" strokeLinecap="round" />
            <path d="M17.5 7a7.5 7.5 0 0 1 0 10" strokeLinecap="round" />
          </>
        ) : (
          <path d="m16 10 4 4m0-4-4 4" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

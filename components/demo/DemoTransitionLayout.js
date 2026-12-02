"use client";

import { createContext, useContext, useMemo } from "react";
import { usePathname } from "next/navigation";
import SceneTransition from "@/components/transitions/SceneTransition";
import { FrozenRouter } from "@/components/transitions/PageTransition";
import DemoProgressBar from "@/components/demo/ui/DemoProgressBar";
import { getDemoProgress } from "@/data/demoProgress";

const DemoTransitionContext = createContext(null);

export function useDemoTransition() {
  const context = useContext(DemoTransitionContext);

  if (!context) {
    throw new Error(
      "useDemoTransition debe utilizarse dentro de DemoTransitionLayout",
    );
  }

  return context;
}

export default function DemoTransitionLayout({ children }) {
  const pathname = usePathname();
  const progress = getDemoProgress(pathname);

  return (
    <div className="relative min-h-svh overflow-hidden">
      <DemoProgressBar
        current={progress.current}
        total={progress.total}
      />
      <SceneTransition
        className="absolute inset-0 min-h-svh"
        sceneKey={pathname}
        sequence="cinematic"
        variant="portal"
        mode="wait"
        waitForReady
      >
        {(transitionContext) => (
          <DemoTransitionProvider value={transitionContext}>
            <FrozenRouter>{children}</FrozenRouter>
          </DemoTransitionProvider>
        )}
      </SceneTransition>
    </div>
  );
}

function DemoTransitionProvider({ children, value }) {
  const exposedContext = useMemo(
    () => ({
      getSlotProps: value.getSlotProps,
      isInteractionLocked: value.isInteractionLocked,
      onReady: value.onReady,
      phase: value.phase,
    }),
    [
      value.getSlotProps,
      value.isInteractionLocked,
      value.onReady,
      value.phase,
    ],
  );

  return (
    <DemoTransitionContext.Provider value={exposedContext}>
      {children}
    </DemoTransitionContext.Provider>
  );
}

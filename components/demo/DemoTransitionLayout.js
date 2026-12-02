"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import { usePathname } from "next/navigation";
import SceneTransition from "@/components/transitions/SceneTransition";
import { FrozenRouter } from "@/components/transitions/PageTransition";
import DemoProgressBar from "@/components/demo/ui/DemoProgressBar";
import DemoParticleLoader from "@/components/demo/finalDemo/DemoParticleLoader";
import { getDemoProgress } from "@/data/demoProgress";

const DemoTransitionContext = createContext(null);
const FINAL_DEMO_PATH = "/demo/finalDemo";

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
  const initialPathRef = useRef(pathname);
  const [sceneStatus, setSceneStatus] = useState({
    key: null,
    loading: false,
    ready: false,
  });

  const markSceneMounted = useCallback((sceneKey) => {
    if (sceneKey !== FINAL_DEMO_PATH || initialPathRef.current !== sceneKey) {
      return;
    }

    setSceneStatus({
      key: sceneKey,
      loading: true,
      ready: false,
    });
  }, []);

  const startLoading = useCallback((sceneKey) => {
    if (sceneKey !== FINAL_DEMO_PATH) return;

    setSceneStatus({
      key: sceneKey,
      loading: true,
      ready: false,
    });
  }, []);

  const handleExitComplete = useCallback(() => {
    setSceneStatus({
      key: pathname,
      loading: pathname === FINAL_DEMO_PATH,
      ready: false,
    });
  }, [pathname]);

  const markSceneReady = useCallback((sceneKey) => {
    setSceneStatus((current) =>
      current.key === sceneKey
        ? { ...current, loading: false, ready: true }
        : current,
    );
  }, []);

  const isFinalSceneLoading =
    sceneStatus.key === FINAL_DEMO_PATH &&
    sceneStatus.loading &&
    !sceneStatus.ready;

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
        onExitComplete={handleExitComplete}
      >
        {(transitionContext) => (
          <DemoTransitionProvider
            onSceneMounted={markSceneMounted}
            onSceneReady={markSceneReady}
            onStartLoading={startLoading}
            sceneKey={pathname}
            value={transitionContext}
          >
            <FrozenRouter>{children}</FrozenRouter>
          </DemoTransitionProvider>
        )}
      </SceneTransition>
      {isFinalSceneLoading && (
        <section
          className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#070914]"
          role="status"
          aria-label="Cargando la escena final"
        >
          <DemoParticleLoader className="h-40 w-40 sm:h-52 sm:w-52" />
        </section>
      )}
    </div>
  );
}

function DemoTransitionProvider({
  children,
  onSceneMounted,
  onSceneReady,
  onStartLoading,
  sceneKey,
  value,
}) {
  useEffect(() => {
    onSceneMounted(sceneKey);
  }, [onSceneMounted, sceneKey]);

  const { onReady } = value;
  const handleReady = useCallback(
    (metadata) => {
      onSceneReady(sceneKey);
      onReady(metadata);
    },
    [onReady, onSceneReady, sceneKey],
  );

  const exposedContext = useMemo(
    () => ({
      getSlotProps: value.getSlotProps,
      isInteractionLocked: value.isInteractionLocked,
      onReady: handleReady,
      phase: value.phase,
      startLoading: onStartLoading,
    }),
    [
      value.getSlotProps,
      value.isInteractionLocked,
      handleReady,
      onStartLoading,
      value.phase,
    ],
  );

  return (
    <DemoTransitionContext.Provider value={exposedContext}>
      {children}
    </DemoTransitionContext.Provider>
  );
}

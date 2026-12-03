"use client";

import { useCallback, useEffect, useState } from "react";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import PreHub from "@/components/hub/PreHub";
import { preloadHubAssets } from "@/components/hub/HubPortal3D";
import { playDemoSound } from "@/components/audio/DemoSoundEffects";
import { useDemoTransition } from "@/components/demo/DemoTransitionLayout";
import DemoParticleLoader from "@/components/demo/finalDemo/DemoParticleLoader";
import HubDemoScene from "@/components/demo/hubDemo/HubDemoScene";
import SceneTransition from "@/components/transitions/SceneTransition";

const DOOR_SOUNDS = {
  "Puerta de fuego": "fire",
  "Puerta de agua": "water",
  "Puerta de cristal": "glass",
  "Puerta sin nombre": "magic",
};

export default function HubDemo() {
  const router = useRouter();
  const transitionContext = useDemoTransition();
  const { onReady } = transitionContext;
  const [activeScene, setActiveScene] = useState("prehub");
  const [isHubLoading, setIsHubLoading] = useState(false);
  const hubAssetsPromiseRef = useRef(null);

  const ensureHubAssets = useCallback(() => {
    if (!hubAssetsPromiseRef.current) {
      hubAssetsPromiseRef.current = preloadHubAssets()
        .catch((error) => {
          hubAssetsPromiseRef.current = null;
          throw error;
        });
    }

    return hubAssetsPromiseRef.current;
  }, []);

  useEffect(() => {
    if (activeScene !== "prehub") {
      return undefined;
    }

    function handleDoorSelection(event) {
      if (!(event.target instanceof Element)) return;

      const door = event.target.closest("button[aria-label]");
      const doorLabel = door?.getAttribute("aria-label");
      const sound = doorLabel ? DOOR_SOUNDS[doorLabel] : null;

      if (!sound) return;

      void playDemoSound(sound);
    }

    document.addEventListener("click", handleDoorSelection, true);

    return () => {
      document.removeEventListener("click", handleDoorSelection, true);
    };
  }, [activeScene]);

  const handlePreHubReady = useCallback(
    (metadata = {}) => {
      const canvasCount = Number(metadata.canvasCount || 0);

      if (
        metadata.mounted !== true ||
        metadata.canvasReady !== true ||
        canvasCount < 1
      ) {
        return;
      }

      onReady({
        canvasCount,
        scene: "prehub",
      });
    },
    [onReady],
  );

  const handleKeyFound = useCallback(() => {
    void playDemoSound("reveal");
    void ensureHubAssets().catch(() => undefined);
  }, [ensureHubAssets]);

  const handlePreHubComplete = useCallback(async () => {
    const assetsPromise = ensureHubAssets();

    setIsHubLoading(true);
    await assetsPromise.catch(() => undefined);
    setActiveScene("hub");
  }, [ensureHubAssets]);

  const handleHubReady = useCallback(() => {
    setIsHubLoading(false);
  }, []);

  const handleDemoPhaseChange = useCallback(
    ({ phase } = {}) => {
      if (phase === "rose-approach-complete") {
        router.push("/demo/tiendaDemo");
      }
    },
    [router],
  );

  return (
    <div className="relative min-h-svh overflow-hidden bg-app-background">
      <SceneTransition
        sceneKey={activeScene}
        variant="grow"
        mode="wait"
        waitForReady={false}
        animateInitial={activeScene !== "prehub"}
        className="absolute inset-0 min-h-svh overflow-hidden"
      >
        {activeScene === "hub" ? (
          <HubDemoScene
            onDemoPhaseChange={handleDemoPhaseChange}
            onReady={handleHubReady}
          />
        ) : (
          <PreHub
            onComplete={handlePreHubComplete}
            onKeyFound={handleKeyFound}
            onReady={handlePreHubReady}
            transitionContext={transitionContext}
          />
        )}
      </SceneTransition>
      {isHubLoading && (
        <section
          className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#070914]"
          role="status"
          aria-label="Cargando el portal del hub"
        >
          <DemoParticleLoader className="h-40 w-40 sm:h-52 sm:w-52" />
        </section>
      )}
    </div>
  );
}

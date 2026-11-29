"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PreHub from "@/components/hub/PreHub";
import { playDemoSound } from "@/components/audio/DemoSoundEffects";
import { useDemoTransition } from "@/components/demo/DemoTransitionLayout";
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
    <SceneTransition
      sceneKey={activeScene}
      variant="grow"
      mode="wait"
      waitForReady={false}
      animateInitial={activeScene !== "prehub"}
      className="min-h-svh"
    >
      {activeScene === "hub" ? (
        <HubDemoScene onDemoPhaseChange={handleDemoPhaseChange} />
      ) : (
        <PreHub
          onComplete={() => setActiveScene("hub")}
          onKeyFound={handleKeyFound}
          onReady={handlePreHubReady}
          transitionContext={transitionContext}
        />
      )}
    </SceneTransition>
  );
}

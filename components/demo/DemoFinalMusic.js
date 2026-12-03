"use client";

import { usePathname } from "next/navigation";
import AmbientMusic from "@/components/audio/AmbientMusic";
import { DEMO_MUSIC_VOLUMES } from "@/components/audio/DemoSoundEffects";

const AMBIENT_DEMO_ROUTES = new Set([
  "/",
  "/demo",
  "/demo/hubDemo",
  "/demo/tiendaDemo",
]);

const FINAL_DEMO_ROUTES = new Set([
  "/demo/legendDemo",
  "/demo/finalDemo",
]);

export default function DemoFinalMusic() {
  const pathname = usePathname();
  const isDemoAudioRoute =
    pathname === "/" || pathname === "/demo" || pathname?.startsWith("/demo/");
  const isAmbientDemoRoute = AMBIENT_DEMO_ROUTES.has(pathname);
  const isFinalDemoRoute = FINAL_DEMO_ROUTES.has(pathname);

  if (!isDemoAudioRoute) {
    return null;
  }

  return (
    <>
      <AmbientMusic
        fadeDuration={1400}
        src={isAmbientDemoRoute ? "/audio/ambient.mp3" : null}
        volume={DEMO_MUSIC_VOLUMES.ambient}
      />
      <AmbientMusic
        fadeDuration={1400}
        src={isFinalDemoRoute ? "/audio/finalA.mp3" : null}
        volume={DEMO_MUSIC_VOLUMES.final}
      />
    </>
  );
}

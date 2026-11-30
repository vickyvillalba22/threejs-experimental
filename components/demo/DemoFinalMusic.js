"use client";

import { usePathname } from "next/navigation";
import AmbientMusic from "@/components/audio/AmbientMusic";

const AMBIENT_DEMO_ROUTES = new Set([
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
  const isAmbientDemoRoute = AMBIENT_DEMO_ROUTES.has(pathname);
  const isFinalDemoRoute = FINAL_DEMO_ROUTES.has(pathname);

  return (
    <>
      <AmbientMusic
        fadeDuration={1400}
        src={isAmbientDemoRoute ? "/audio/ambient.mp3" : null}
        volume={0.18}
      />
      <AmbientMusic
        fadeDuration={1400}
        src={isFinalDemoRoute ? "/audio/finalA.mp3" : null}
        volume={0.35}
      />
    </>
  );
}

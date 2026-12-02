"use client";

import { usePathname } from "next/navigation";
import ParticleTrail from "@/components/ParticleTrail";

export default function DemoParticleTrail() {
  const pathname = usePathname();

  if (pathname === "/demo/legendDemo") {
    return null;
  }

  return (
    <ParticleTrail
      interactiveGesture={false}
      maxPixelRatio={1.25}
      particleLimit={800}
      powerPreference="low-power"
      trailDensity={0.65}
    />
  );
}

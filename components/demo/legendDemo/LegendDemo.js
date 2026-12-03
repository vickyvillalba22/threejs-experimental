"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useDemoTransition } from "@/components/demo/DemoTransitionLayout";
import DemoContinueButton from "@/components/demo/ui/DemoContinueButton";
import SmokeReveal from "@/components/transitions/SmokeReveal";
import LegendLiquidEffect from "@/components/demo/legendDemo/LegendLiquidEffect";

export default function LegendDemo({ title, description }) {
  const router = useRouter();
  const { onReady, startLoading } = useDemoTransition();
  const shouldReduceMotion = useReducedMotion();
  const imageRef = useRef(null);
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  function handleContinue() {
    startLoading("/demo/finalDemo");
    window.setTimeout(() => router.push("/demo/finalDemo"), 0);
  }

  useEffect(() => {
    onReady({ scene: "legend-demo" });
  }, [onReady]);

  useEffect(() => {
    if (imageRef.current?.complete) {
      setIsImageLoaded(true);
    }
  }, []);

  return (
    <main className="relative min-h-svh overflow-hidden bg-black">
      <motion.img
        ref={imageRef}
        src="/imgs/legend_demo.png"
        alt="Legend"
        className="absolute inset-0 h-full w-full object-cover"
        initial={{ opacity: 0 }}
        animate={{ opacity: isImageLoaded ? 1 : 0 }}
        transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
        onLoad={() => setIsImageLoaded(true)}
        onError={() => setIsImageLoaded(true)}
        draggable={false}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-l from-black/65 via-black/15 to-transparent"
        aria-hidden="true"
      />
      <LegendLiquidEffect />
      {isImageLoaded && (
        <section
          className="absolute right-[7%] top-[43%] w-[86vw] -translate-y-1/2 text-left text-app-text sm:right-[6%] sm:top-[38%] sm:w-[min(38rem,42vw)]"
          aria-labelledby="legend-demo-title"
        >

          <SmokeReveal
            as="h1"
            id="legend-demo-title"
            className="mt-3 font-app-display text-5xl font-normal leading-none sm:text-7xl"
            delay={shouldReduceMotion ? 0 : 0.3}
            duration={1.5}
          >
            {title}
          </SmokeReveal>
          <ul
            className="mt-6 max-w-xl space-y-3 p-0 text-base leading-relaxed text-white/75 sm:text-[35px]"
            style={{ listStyle: "none" }}
          >
            {description.map((item, index) => (
              <SmokeReveal
                as="li"
                key={item}
                delay={shouldReduceMotion ? 0 : 0.55 + index * 2}
                duration={1.7}
              >
                {item}
              </SmokeReveal>
            ))}
          </ul>
        </section>
      )}
      {isImageLoaded && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-10 sm:bottom-6 sm:right-6">
          <DemoContinueButton
            delay={shouldReduceMotion ? 0 : 2.35}
            onClick={handleContinue}
          />
        </div>
      )}
    </main>
  );
}

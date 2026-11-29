"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FinalAScene from "@/components/chapters/final/FinalAScene";
import { useDemoTransition } from "@/components/demo/DemoTransitionLayout";
import DemoWishModal from "@/components/demo/finalDemo/DemoWishModal";
import { useDemoWishes } from "@/hooks/useDemoWishes";

export default function FinalDemo() {
  const router = useRouter();
  const { onReady } = useDemoTransition();
  const [wishes, setWishes] = useState([]);
  const { isSaving, ready, saveWish } = useDemoWishes(setWishes);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const [hasSubmittedWish, setHasSubmittedWish] = useState(false);
  const [isWishAnimationComplete, setIsWishAnimationComplete] = useState(false);
  const hasSubmittedWishRef = useRef(false);

  return (
    <main className="relative min-h-svh overflow-hidden bg-[#070914]">
      <FinalAScene
        wishes={wishes}
        onReady={() => {
          setIsSceneReady(true);
          onReady({ scene: "final-demo" });
        }}
        onWishesReady={() => {
          if (hasSubmittedWishRef.current) {
            setIsWishAnimationComplete(true);
          }
        }}
      />
      {(!isSceneReady || !ready) && (
        <section
          className="absolute inset-0 z-10 grid place-items-center bg-[#070914] text-center text-white/65"
          aria-live="polite"
        >
          <p className="px-6 text-sm tracking-[0.08em]">
            Las estrellas te guían hacia tu deseo.
          </p>
        </section>
      )}
      {isSceneReady && ready && !hasSubmittedWish && (
        <DemoWishModal
          isSaving={isSaving}
          onComplete={() => {
            hasSubmittedWishRef.current = true;
            setHasSubmittedWish(true);
          }}
          onSubmitWish={saveWish}
        />
      )}
      {hasSubmittedWish && (
        <section
          className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center px-6 text-center"
          aria-live="polite"
        >
          <p className="max-w-xl font-app-display text-2xl leading-tight text-white drop-shadow-[0_0_18px_rgba(255,224,130,0.45)] sm:text-4xl">
            Tu deseo ha sido recibido por el cielo.
          </p>
        </section>
      )}
      {hasSubmittedWish && isWishAnimationComplete && (
        <button
          type="button"
          className="fixed bottom-6 left-1/2 z-20 -translate-x-1/2 border border-white/35 bg-black/25 px-5 py-3 text-xs tracking-[0.18em] text-white backdrop-blur-sm transition-colors hover:border-[#ffe7a1] hover:text-[#ffe7a1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffe7a1]"
          onClick={() => router.push("/demo")}
        >
          VOLVER AL INICIO
        </button>
      )}
    </main>
  );
}

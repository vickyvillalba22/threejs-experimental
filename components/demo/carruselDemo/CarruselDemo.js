"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import CarruselScene from "@/components/chapters/carrusel/CarruselScene";
import {
  createDemoSoundDirectionController,
  playDemoSound,
  stopDemoSound,
} from "@/components/audio/DemoSoundEffects";
import { useDemoTransition } from "@/components/demo/DemoTransitionLayout";
import DemoCardBurst from "@/components/demo/carruselDemo/DemoCardBurst";
import DemoHatReveal from "@/components/demo/carruselDemo/DemoHatReveal";
import SmokeReveal from "@/components/transitions/SmokeReveal";

const CAROUSEL_FADE_OUT = 1400;

const MAGIC_SPARKLES = [
  { left: "13%", top: "34%", x: -34, y: -42, delay: 0 },
  { left: "24%", top: "68%", x: -18, y: 36, delay: 0.08 },
  { left: "36%", top: "26%", x: 22, y: -48, delay: 0.16 },
  { left: "48%", top: "74%", x: -28, y: 28, delay: 0.24 },
  { left: "58%", top: "21%", x: 30, y: -34, delay: 0.32 },
  { left: "69%", top: "63%", x: 42, y: 20, delay: 0.4 },
  { left: "78%", top: "31%", x: 26, y: -28, delay: 0.48 },
  { left: "88%", top: "70%", x: 18, y: 38, delay: 0.56 },
  { left: "18%", top: "52%", x: -42, y: 8, delay: 0.64 },
  { left: "31%", top: "45%", x: -24, y: -18, delay: 0.72 },
  { left: "63%", top: "48%", x: 34, y: 12, delay: 0.8 },
  { left: "84%", top: "49%", x: 38, y: -16, delay: 0.88 },
];

export default function CarruselDemo() {
  const { onReady } = useDemoTransition();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const counterRef = useRef(null);
  const completionStartedRef = useRef(false);
  const legendNavigationStartedRef = useRef(false);
  const carouselSoundRef = useRef(null);
  const [foundCards, setFoundCards] = useState(0);
  const [flyingCards, setFlyingCards] = useState([]);
  const [cardBurstActive, setCardBurstActive] = useState(false);
  const [hatInteractionEnabled, setHatInteractionEnabled] = useState(false);
  const phase = foundCards === 7 ? "completion" : "search";

  useEffect(() => {
    onReady({ scene: "carrusel-demo" });
  }, [onReady]);

  useEffect(() => {
    const carouselSound = createDemoSoundDirectionController("carrusel", {
      fadeIn: 1200,
      fadeOut: CAROUSEL_FADE_OUT,
      playbackRate: 1,
    });
    carouselSoundRef.current = carouselSound;
    void carouselSound.start();

    return () => {
      carouselSound.stop();
      stopDemoSound("cards", { fadeOut: 300 });
      window.setTimeout(
        () => carouselSound.dispose(),
        CAROUSEL_FADE_OUT + 100,
      );
      carouselSoundRef.current = null;
    };
  }, []);

  function handleCarouselRotationStart() {
    void carouselSoundRef.current?.start();
  }

  function handleCarouselRotationChange({ deltaRotation } = {}) {
    if (!deltaRotation) return;

    carouselSoundRef.current?.setDirection(deltaRotation);
  }

  function handleCarouselRotationEnd() {
    carouselSoundRef.current?.setDirection(1);
  }

  function handleCardsBurstStart() {
    void playDemoSound("cards", {
      loop: true,
    });
  }

  function handleCardsBurstComplete() {
    stopDemoSound("cards", { fadeOut: 500 });
    setHatInteractionEnabled(true);
  }

  function handleCardFound() {
    if (completionStartedRef.current) return;

    setFoundCards((current) => {
      const nextValue = Math.min(current + 1, 7);

      if (nextValue === 7) {
        completionStartedRef.current = true;
      }

      return nextValue;
    });
  }

  function handleCardFoundDetails({ value, clientX, clientY }) {
    const counterBounds = counterRef.current?.getBoundingClientRect();
    if (!counterBounds) return;

    void playDemoSound("shush");

    const flyingCard = {
      id: `${value}-${Date.now()}`,
      value,
      x: clientX,
      y: clientY,
      targetX: counterBounds.left + counterBounds.width / 2 - 28,
      targetY: counterBounds.top + counterBounds.height / 2 - 38,
    };

    setFlyingCards((current) => [...current, flyingCard]);
  }

  function removeFlyingCard(id) {
    setFlyingCards((current) => current.filter((card) => card.id !== id));
  }

  function handleHatFlipped(isFlipped) {
    if (!isFlipped || !hatInteractionEnabled || legendNavigationStartedRef.current) {
      return;
    }

    legendNavigationStartedRef.current = true;
    router.push("/demo/legendDemo");
  }

  return (
    <main className="relative min-h-svh overflow-hidden bg-[#09090c]">
      <motion.div
        className={`absolute inset-0 ${phase === "completion" ? "pointer-events-none" : ""}`}
        animate={
          phase === "completion"
            ? {
                opacity: 0,
                scale: 0.72,
                filter: "blur(12px)",
                rotate: 4,
              }
            : {
                opacity: 1,
                scale: 1,
                filter: "blur(0px)",
                rotate: 0,
              }
        }
        transition={
          phase === "completion" && !shouldReduceMotion
            ? { duration: 1.3, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0 }
        }
        style={{ transformOrigin: "50% 50%", willChange: "transform, opacity, filter" }}
        aria-hidden={phase === "completion" || undefined}
      >
        <CarruselScene
          onCardFound={handleCardFound}
          onCardFoundDetails={handleCardFoundDetails}
          onUserRotationStart={handleCarouselRotationStart}
          onUserRotationChange={handleCarouselRotationChange}
          onUserRotationEnd={handleCarouselRotationEnd}
        />
      </motion.div>

      <AnimatePresence>
        {phase === "completion" && (
          <motion.div
            className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
          >
            {MAGIC_SPARKLES.map((sparkle, index) => (
              <motion.span
                key={`${sparkle.left}-${sparkle.top}-${index}`}
                className="absolute h-1.5 w-1.5 rounded-full bg-[#fff4dc] shadow-[0_0_0.8rem_0.25rem_rgba(255,210,132,0.85)] sm:h-2 sm:w-2"
                style={{ left: sparkle.left, top: sparkle.top }}
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0, 1.6, 0],
                  x: [0, sparkle.x, sparkle.x * 1.4],
                  y: [0, sparkle.y, sparkle.y * 1.4],
                }}
                transition={{
                  duration: 1.15,
                  delay: sparkle.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "completion" && (
        <>
          <motion.div
            className={`absolute inset-0 z-[4] ${
              hatInteractionEnabled
                ? "pointer-events-auto"
                : "pointer-events-none"
            }`}
            animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
            transition={{ duration: 0 }}
            style={{
              transformOrigin: "50% 50%",
              willChange: "transform, opacity, filter",
            }}
            aria-hidden="true"
          >
            <DemoHatReveal
              reducedMotion={shouldReduceMotion}
              interactionEnabled={hatInteractionEnabled}
              onFlipped={handleHatFlipped}
              onSettled={() => setCardBurstActive(true)}
            />
          </motion.div>
          {cardBurstActive && (
            <DemoCardBurst
              reducedMotion={shouldReduceMotion}
              onStart={handleCardsBurstStart}
              onComplete={handleCardsBurstComplete}
            />
          )}
        </>
      )}

      <AnimatePresence>
        {hatInteractionEnabled && (
          <SmokeReveal
            as="section"
            key="hat-instruction"
            className="pointer-events-none absolute inset-x-4 bottom-90 z-10 mx-auto w-full text-center"
            aria-label="Instrucción para descubrir la identidad del mago"
            delay={0.12}
            duration={1.45}
          >
            <p className="text-[1.35rem] leading-relaxed text-app-text sm:text-[2.5rem]">
              Gira el sombrero hacia arriba para descubrir la identidad del mago.
            </p>
          </SmokeReveal>
        )}
      </AnimatePresence>

      <motion.div
        ref={counterRef}
        className="pointer-events-none absolute left-5 top-1/2 z-10 -translate-y-1/2 text-app-text sm:left-8"
        animate={
          phase === "completion"
            ? { opacity: 0, y: -18, filter: "blur(7px)" }
            : { opacity: 1, y: 0, filter: "blur(0px)" }
        }
        transition={
          phase === "completion"
            ? {
                duration: 0.45,
                delay: shouldReduceMotion ? 0 : 1.15,
                ease: [0.22, 1, 0.36, 1],
              }
            : { duration: 0 }
        }
        aria-live="polite"
        aria-label={`${foundCards} de 7 cartas encontradas`}
      >
        <p className="mb-5 max-w-52 text-left text-[20px] leading-snug text-app-subtle sm:mb-8 sm:max-w-[8em] sm:text-[45px]">
          Juntá las cartas escondidas haciendo clic sobre ellas.
        </p>
        <motion.p
          className="relative inline-flex items-center font-app-display text-4xl font-normal leading-none sm:text-[80px]"
          animate={
            phase === "completion"
              ? shouldReduceMotion
                ? { color: "#fff4dc", textShadow: "0 0 22px rgba(255, 210, 132, 0.9)" }
                : {
                    color: ["#f4eee5", "#fff4dc", "#f4eee5"],
                    textShadow: [
                      "0 0 0 rgba(255, 210, 132, 0)",
                      "0 0 26px rgba(255, 210, 132, 0.95)",
                      "0 0 0 rgba(255, 210, 132, 0)",
                    ],
                  }
              : { color: "#ededed", textShadow: "0 0 0 rgba(255, 210, 132, 0)" }
          }
          transition={
            phase === "completion" && !shouldReduceMotion
              ? { duration: 1.15, ease: "easeInOut", repeat: Infinity }
              : { duration: 0.2 }
          }
        >
          <AnimatePresence>
            {phase === "completion" && (
              <motion.span
                key="completion-ring"
                className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ffd284]/90 shadow-[0_0_1.5rem_rgba(255,210,132,0.8)] sm:h-32 sm:w-32"
                initial={{ opacity: 0.9, scale: 0.2 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 0, scale: 1.25 }
                    : { opacity: [0.9, 0.65, 0], scale: [0.2, 1.3, 2.8] }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.2 }
                    : { duration: 1.25, ease: [0.16, 1, 0.3, 1] }
                }
                aria-hidden="true"
              />
            )}
          </AnimatePresence>
          <span className="relative z-1">{foundCards}</span>
          <span className="relative z-1 mx-2 text-app-subtle">/</span>
          <span className="relative z-1 text-2xl text-app-muted sm:text-[80px]">7</span>
        </motion.p>
        <p className="mt-2 text-[2rem] text-app-subtle">
          Cartas encontradas
        </p>
      </motion.div>

      <motion.div
        className="pointer-events-none absolute right-[4%] top-[39%] z-10 flex w-36 flex-col items-center text-center text-app-text sm:right-[9%] sm:top-[37%]"
        animate={
          phase === "completion"
            ? { opacity: 0, y: -16, filter: "blur(6px)" }
            : shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: [0.68, 1, 0.68], y: [0, -5, 0] }
        }
        transition={
          phase === "completion"
            ? {
                duration: 0.45,
                delay: shouldReduceMotion ? 0 : 1.15,
                ease: [0.22, 1, 0.36, 1],
              }
            : shouldReduceMotion
            ? { duration: 0 }
            : { duration: 2.2, ease: "easeInOut", repeat: Infinity }
        }
        aria-hidden="true"
      >
        <span className="font-app-display text-base leading-tight sm:text-[30px]">
          Prueba rotar
          <br />
          el carrusel!
        </span>
        <svg
          className="mt-2 w-20 -rotate-[18deg] text-app-accent sm:w-24"
          viewBox="0 0 80 52"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M72 8C62 31 39 43 11 42M11 42l12-8M11 42l14 4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>

      <AnimatePresence>
        {flyingCards.map((card) => (
          <motion.div
            key={card.id}
            className="pointer-events-none fixed z-20 flex h-19 w-14 items-center justify-center rounded-[0.3rem] border border-[#9d2531]/70 bg-[#f7f0e4] text-2xl font-serif text-[#9d2531] shadow-[0_0.3rem_1rem_rgba(0,0,0,0.4)]"
            initial={{
              opacity: 0.95,
              left: card.x - 28,
              top: card.y - 38,
              scale: 1,
              rotate: 0,
            }}
            animate={{
              opacity: [0.95, 1, 0],
              left: card.targetX,
              top: card.targetY,
              scale: [1, 1.12, 0.45],
              rotate: [0, -8, 0],
            }}
            transition={{
              duration: 0.8,
              ease: [0.16, 1, 0.3, 1],
              times: [0, 0.35, 1],
            }}
            onAnimationComplete={() => removeFlyingCard(card.id)}
            aria-hidden="true"
          >
            {card.value}
          </motion.div>
        ))}
      </AnimatePresence>
    </main>
  );
}

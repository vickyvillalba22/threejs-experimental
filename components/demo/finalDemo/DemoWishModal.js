"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const INTRO_FRAGMENTS = [
  "Legend te ha concedido un deseo...",
  "y en Caraval, éstos no desaparecen.",
  "Cada deseo encuentra un lugar en el cielo.",
  "Algunos ya brillan sobre ti.",
  "Ahora puedes dejar el tuyo.",
];

export const DEFERRED_VISUAL_FRAGMENTS = [
  "Cada estrella guarda un deseo.",
  "Algunas llegaron antes que tú.",
  "Acércate: todavía conservan su luz.",
];

const AUTO_ADVANCE_DELAY = 3200;

export default function DemoWishModal({
  onComplete,
  onSubmitWish,
  isSaving = false,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [stage, setStage] = useState("intro");
  const [fragmentIndex, setFragmentIndex] = useState(0);
  const [wishValue, setWishValue] = useState("");
  const [error, setError] = useState("");
  const fragments = INTRO_FRAGMENTS;
  const isLastFragment = fragmentIndex === fragments.length - 1;

  useEffect(() => {
    if (stage !== "intro" || isLastFragment) return undefined;

    const timer = window.setTimeout(() => {
      setFragmentIndex((currentIndex) =>
        Math.min(currentIndex + 1, fragments.length - 1),
      );
    }, AUTO_ADVANCE_DELAY);

    return () => window.clearTimeout(timer);
  }, [fragmentIndex, fragments.length, isLastFragment, stage]);

  function handleContinue() {
    if (!isLastFragment) {
      setFragmentIndex((currentIndex) =>
        Math.min(currentIndex + 1, fragments.length - 1),
      );
      return;
    }

    setStage("form");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextWish = wishValue.trim();

    if (!nextWish) {
      setError("Escribe un deseo antes de entregarlo.");
      return;
    }

    setError("");
    const wasSaved = await onSubmitWish?.(nextWish);

    if (wasSaved !== false) {
      onComplete?.(wasSaved);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-20 grid place-items-center bg-black/45 px-5 py-8 backdrop-blur-[3px]"
      initial={{
        opacity: 0,
        scale: shouldReduceMotion ? 1 : 1.025,
      }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.9,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <section
        className="w-full max-w-xl px-6 py-9 text-center sm:px-12 sm:py-12"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-wish-intro-title"
      >
        <h2
          id="demo-wish-intro-title"
          className="sr-only"
        >
          Los deseos de Caraval
        </h2>

        {stage === "intro" ? (
          <>
            <div
              className="mt-8 flex min-h-32 items-center justify-center sm:min-h-36"
              aria-live="polite"
              aria-atomic="true"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={`intro-${fragmentIndex}`}
                  className="max-w-md font-app-display text-3xl leading-tight text-white sm:text-[4em]"
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -14 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.65 }}
                >
                  {fragments[fragmentIndex]}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex items-center justify-center gap-2" aria-hidden="true">
              {fragments.map((fragment, index) => (
                <span
                  key={fragment}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    index === fragmentIndex
                      ? "w-8 bg-[#ffe7a1]"
                      : index < fragmentIndex
                        ? "w-1.5 bg-[#ffe7a1]/70"
                        : "w-1.5 bg-white/25"
                  }`}
                />
              ))}
            </div>

            {isLastFragment && (
              <button
                type="button"
                className="mt-9 border border-white/35 rounded-2xl px-5 py-3 text-[20px] font-bold tracking-[0.18em] text-white transition-colors hover:border-[#ffe7a1] hover:text-[#ffe7a1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffe7a1]"
                onClick={handleContinue}
              >
                CONTINUAR
              </button>
            )}
          </>
        ) : (
          <motion.form
            className="mt-8"
            onSubmit={handleSubmit}
            initial={{
              opacity: 0,
              y: shouldReduceMotion ? 0 : 14,
            }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.65,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <label
              className="block font-app-display text-3xl leading-tight text-white sm:text-[4em]"
              htmlFor="demo-wish"
            >
              Escribe tu deseo
            </label>
            <textarea
              id="demo-wish"
              className="mt-8 min-h-32 w-full resize-none bg-transparent p-0 text-center text-lg leading-relaxed text-white border border-white/50 rounded-2xl placeholder:text-white/40 sm:text-[30px]"
              value={wishValue}
              onChange={(event) => {
                setWishValue(event.target.value);
                if (error) setError("");
              }}
              maxLength={280}
              placeholder="Mi deseo es..."
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "demo-wish-error" : "demo-wish-count"}
              autoFocus
            />
            <p id="demo-wish-count" className="mt-3 text-[20px] text-white/45">
              {wishValue.length}/280
            </p>
            {error && (
              <p id="demo-wish-error" className="mt-3 text-[20px] text-[#ffc4b8]" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="mt-7 border border-white/35 rounded-2xl px-5 py-3 text-[20px] font-bold tracking-[0.18em] text-white transition-colors hover:border-[#ffe7a1] hover:text-[#ffe7a1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffe7a1] disabled:cursor-wait disabled:opacity-50"
              disabled={isSaving}
            >
              {isSaving ? "GUARDANDO…" : "ENTREGAR EL DESEO"}
            </button>
          </motion.form>
        )}
      </section>
    </motion.div>
  );
}

export default function DemoProgressBar({ current, total }) {
  const safeTotal = Math.max(1, total);
  const safeCurrent = Math.min(Math.max(0, current), safeTotal);
  const percentage = (safeCurrent / safeTotal) * 100;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[110] flex w-[min(12rem,calc(100vw-2rem))] items-center gap-3 sm:right-6 sm:top-6">
      <div
        aria-label={`Progreso de la demo: ${safeCurrent} de ${safeTotal} escenas`}
        aria-valuemax={safeTotal}
        aria-valuemin={0}
        aria-valuenow={safeCurrent}
        className="h-3 min-w-0 flex-1 overflow-hidden rounded-full border border-white/25 bg-black/35 backdrop-blur-sm"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-white/85 transition-[width] duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="shrink-0 text-[20px] font-medium tracking-[0.12em] text-white/80">
        {safeCurrent}/{safeTotal}
      </span>
    </div>
  );
}

import Link from "next/link";
import HomeParticleBurst from "@/components/HomeParticleBurst";

export default function HomeSelector() {
  return (
    <main className="relative isolate grid min-h-svh place-items-center overflow-hidden bg-app-background px-6 py-12 text-app-text">
      <HomeParticleBurst />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] grid place-items-center"
      >
        <div className="home-circle-reveal h-[min(36rem,88vw)] w-[min(36rem,88vw)] rounded-full bg-app-background" />
      </div>
      <section className="relative z-10 isolate w-full max-w-4xl text-center">
        <div className="home-content-reveal relative z-10">
          <p className="text-[20px] tracking-[0.04em] text-app-muted">
            EXPERIENCIA TRANSMEDIA
          </p>
          <h1 className="mt-5 font-app-display text-7xl font-light tracking-wide sm:text-[12rem]">
            CARAVAL
          </h1>
          <p className="mt-2 font-app text-3xl text-app-subtle sm:text-4xl">
            La Isla de los Sueños
          </p>

          <div className="mx-auto mt-10 max-w-2xl gap-4 flex justify-center">
            {/* <Link
            className="hidden rounded-2xl border border-app-text bg-app-text px-6 py-5 text-sm tracking-[0.14em] text-app-background transition-colors hover:border-app-accent hover:bg-app-accent"
            href="/oficial"
          >
            PROBAR EXPERIENCIA COMPLETA
          </Link>*/}
            <Link
              className="rounded-2xl border border-app-border bg-app-surface px-8 py-2 text-[25px] font-medium tracking-[0.04em] text-app-text transition-colors hover:border-app-accent hover:bg-white hover:text-black"
              href="/demo"
            >
              COMENZAR EL VIAJE
            </Link>
          </div>
        </div>
      </section>
      <p className="home-credit-reveal absolute inset-x-0 bottom-4 z-10 px-6 text-center text-[20px] tracking-[0.04em] text-white font-medium">
        Inspirado en la novela &quot;Caraval&quot; de Stephanie Garber | Adaptación por Victoria Villalba
      </p>
    </main>
  );
}

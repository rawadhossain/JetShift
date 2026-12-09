import { HeroCanvas } from "@/components/HeroCanvas";

export function Hero() {
  return (
    <section aria-labelledby="hero-h" className="relative mx-auto grid max-w-[76rem] items-center gap-4 px-5 pb-16 pt-10 sm:px-8 md:min-h-[calc(100svh-3.5rem)] md:grid-cols-[1fr_1.1fr] md:gap-8 md:py-10">
      <div className="relative z-10">
        <h1 id="hero-h" className="font-display text-balance text-[2.6rem] leading-[1.02] sm:text-[3.4rem] lg:text-[4.1rem]">
          Does a better jet tagger have to be a more fragile one?
        </h1>
        <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-muted md:text-xl">
          We retrained one jet tagger on ATLAS Open Data to see how training and input choices affect its modelling uncertainty.
        </p>
        <a
          href="#problem"
          className="group mt-9 inline-flex h-12 items-center gap-3 rounded-full bg-accent pl-6 pr-5 font-medium text-bg transition-[background-color,transform] duration-200 ease-out hover:bg-[#9cf5d4] active:scale-[0.98]"
        >
          Start the story
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 ease-out group-hover:translate-y-0.5">
            <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" />
          </svg>
        </a>
      </div>
      <div className="relative -mx-5 aspect-square max-h-[78svh] sm:mx-0 md:justify-self-end md:w-full">
        {/* the collision light: a soft warm glow where the beams meet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8%] rounded-full"
          style={{ background: "radial-gradient(closest-side, rgb(255 238 214 / 0.11), rgb(122 240 196 / 0.035) 55%, transparent)" }}
        />
        <HeroCanvas />
      </div>
      <a
        href="#problem"
        aria-label="Scroll to the story"
        className="group absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-faint transition-colors duration-200 hover:text-muted md:flex"
      >
        Scroll
        <span aria-hidden="true" className="relative h-9 w-px overflow-hidden bg-line-strong">
          <span className="absolute inset-x-0 top-0 h-3 bg-fg/70 motion-safe:animate-[cue_2.4s_var(--ease)_infinite]" />
        </span>
      </a>
    </section>
  );
}

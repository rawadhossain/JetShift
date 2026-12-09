import { Term } from "@/components/kit";
import { KIND, R, words, type Kind } from "@/lib/data";
import { SITE } from "@/site";

const { setup } = R;
const million = (i: number) => `${setup.sizes[i].d} million`;

// Schematic glyphs, not data: each one redraws the shape of a finding so the three lessons read at a glance.
const GLYPHS = {
  data: (
    <>
      <path d="M8 60 C40 56 60 30 112 18" className="stroke-all" />
      <path d="M8 44 H112" className="stroke-fg/40" strokeDasharray="3 5" />
    </>
  ),
  noise: (
    <>
      {[14, 30, 41, 55, 63, 78, 92, 106].map((x, i) => (
        <circle key={x} cx={x} cy={40 + ((i * 7) % 13) - 6} r="3.2" className="fill-all/70 stroke-none" />
      ))}
      <path d="M56 22 V58 M52 22 H60 M52 58 H60" className="stroke-fg/40" />
      <path d="M57 34 H63 M60 30 V38" className="stroke-fg" />
    </>
  ),
  route: (
    <>
      <path d="M8 66 C40 60 70 40 92 26" className="stroke-all" />
      <path d="M8 70 C46 68 72 56 92 52" className="stroke-c20" />
      <path d="M92 14 V74" className="stroke-fg/25" strokeDasharray="2 4" />
      <circle cx="92" cy="26" r="4" className="fill-all stroke-none" />
      <circle cx="92" cy="52" r="4" className="fill-c20 stroke-none" />
    </>
  ),
};

const LESSONS: { glyph: keyof typeof GLYPHS; kind: Kind; href: string; title: string; text: string }[] = [
  {
    glyph: "data",
    kind: "first",
    href: "#more-data",
    title: "More data improved sorting, but not the uncertainty",
    text: "Within one kind of network, the uncertainty did not shrink as the tagger got better. The test could not tell whether accuracy alone sets the cost.",
  },
  {
    glyph: "noise",
    kind: "second",
    href: "#retraining",
    title: "Retraining moves the numbers most",
    text: "A new random start moved accuracy about eight times more than its measurement error, and the uncertainties about twice as much. One training per model is too few to compare two models.",
  },
  {
    glyph: "route",
    kind: "second",
    href: "#matched",
    title: "The route to accuracy mattered, for one pair",
    text: "Two set-ups with matched accuracy differed by about four points in modelling uncertainty. They also differ in the particles seen and in training size, so we cannot yet say why.",
  },
];

const LIMITS = [
  ["Why the matched groups differ.", "They changed in two ways at once: the particles each network sees and the amount of training data."],
  ["Whether other networks behave the same.", "We trained only one kind."],
  [
    "Anything at the level of a physics analysis.",
    `The uncertainties follow ATLAS's approximate published procedure, and the signal modelling part rests on about ${setup.signal_about.d} simulated top jets per simulation program.`,
  ],
  [
    "How large training noise is, precisely.",
    `${words(R.groups.all_3M.runs.length).replace(/^./, (c) => c.toUpperCase())} repeat trainings, and three per group in the second test, leave the spreads uncertain by tens of percent.`,
  ],
  ["Whether laptop and cloud trainings match.", "We saw no difference, but the check was too loose to rule one out."],
];

const NEXT = [
  `Train the ${setup.hardest.d}-particle network on ${million(1)} and ${million(3)} jets too, so information and data size each change alone.`,
  "Vary how many particles the network keeps (twenty, thirty, forty) with the data held fixed.",
  "Repeat the matched-accuracy test with a second kind of network.",
  "With bigger simulated top samples, check how much of the signal modelling gap survives.",
];

export function Meaning() {
  return (
    <section id="closing" aria-labelledby="closing-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 py-28 sm:px-8 md:py-40">
      <p className="text-sm text-faint">What it means</p>
      <h2 id="closing-h" className="font-display mt-3 max-w-3xl text-4xl leading-[1.05] sm:text-6xl">
        Better is not one thing
      </h2>

      <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:mt-20 md:grid-cols-3">
        {LESSONS.map((l, i) => (
          <li key={l.glyph} className="bg-bg">
            <a href={l.href} className="group flex h-full flex-col p-6 transition-colors duration-300 hover:bg-surface sm:p-8">
              <svg viewBox="0 0 120 84" className="h-24 w-36 fill-none [&_*]:[stroke-width:2] [&_*]:[stroke-linecap:round]" aria-hidden>
                {GLYPHS[l.glyph]}
              </svg>
              <span className="mt-8 text-xs text-faint">
                <span className="font-mono" data-nocheck>0{i + 1}</span> · {KIND[l.kind].label}
              </span>
              <h3 className="mt-2 text-lg font-medium leading-snug">{l.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{l.text}</p>
              <span className="mt-auto pt-6 text-sm text-faint transition-colors group-hover:text-accent">Back to the finding ↑</span>
            </a>
          </li>
        ))}
      </ol>

      <div className="mt-24 grid gap-8 md:mt-32 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <p className="text-sm text-faint">Beyond physics</p>
        <div className="lede space-y-5">
          <p>
            A model trained on simulation and used on real data faces a <Term id="distribution-shift">distribution shift</Term>: the data it meets
            are not quite the data it learned from. High accuracy on simulated data does not tell you how much of it survives that shift.
          </p>
          <p>
            Repeat trainings of one model can also differ by more than the error on any single measurement. Compare two models on one training
            each, and that noise can pass for a real difference.
          </p>
        </div>
      </div>

      <div className="mt-24 grid gap-14 md:mt-32 md:grid-cols-2 md:gap-16">
        <div>
          <h3 className="font-display text-2xl">What this cannot tell you</h3>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {LIMITS.map(([head, rest]) => (
              <li key={head} className="flex gap-4 py-4 text-[15px] leading-relaxed">
                <span className="mt-2.5 h-px w-3 shrink-0 bg-faint" aria-hidden />
                <p className="text-muted">
                  <span className="text-fg">{head}</span> {rest}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-2xl">What we would ask next</h3>
          <ol className="mt-6 space-y-3">
            {NEXT.map((t, i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-line bg-surface p-5 text-[15px] leading-relaxed text-muted">
                <span className="font-mono text-xs leading-6 text-accent" data-nocheck>
                  0{i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-20 flex flex-wrap gap-3">
        <a
          href={SITE.note}
          className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-bg transition-transform duration-200 active:scale-[0.97]"
        >
          Read the technical note
        </a>
        {[
          [SITE.repo, "Code on GitHub"],
          [SITE.dataset, "The dataset"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="inline-flex min-h-12 items-center rounded-full border border-line-strong px-6 transition-colors duration-200 hover:border-accent hover:text-accent"
          >
            {label}
          </a>
        ))}
      </div>
    </section>
  );
}

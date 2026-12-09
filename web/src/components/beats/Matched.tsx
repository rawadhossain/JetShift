"use client";

import { useState } from "react";
import { Chip, Fold, KeyNumber, Term, useStep } from "@/components/kit";
import { CAPTION, MatchedChart, POINTS } from "@/components/charts/MatchedChart";
import { Table } from "@/components/charts/chart";
import { GapChart, type Row } from "@/components/charts/GapChart";
import { R, abs, one, pm, pm1, runs, words } from "@/lib/data";

const { f2, groups, setup, explore, h0, story } = R;
const c20 = `${setup.hardest.d} hardest particles`;
const comp = explore.components;
const bins = explore.bins.map((b) => b.diff).sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
const PARTS: Row[] = [
  { label: "Signal modelling", ...comp.sig_model },
  { label: "Background shower", ...comp.bkg_ps },
  { label: "Background hadronisation", ...comp.bkg_had },
  { label: "Calorimeter", ...comp.cluster },
  { label: "Tracker", ...comp.track },
  { label: "Extra radiation", ...comp.scale },
].map(({ label, diff, err }) => ({ label, diff, err }));
const BINS: Row[] = explore.bins.map((b) => ({ label: `${b.lo.d} to ${b.hi.d} GeV`, diff: b.diff, err: b.err, hatched: b.filled }));

// Each step names the part of the chart that just changed and repeats its number large, so the text
// column always has something to look at while the chart is pinned.
const STEPS = [
  {
    cue: "Accuracy",
    big: pm1(f2.r50.diff, f2.r50.err),
    text: (
      <>
        The fresh trainings of each set-up land close together in <Term id="r50">background rejection</Term>. Under a rule we fixed in advance,
        this gap counts as matched.
      </>
    ),
  },
  {
    cue: "Uncertainty",
    big: `${one(groups.c20_deciding.model).d}% vs ${one(groups.all_1M_deciding.model).d}%`,
    text: (
      <>
        The set-up that sees only the {c20} leans less on the simulation: its <Term id="modelling-uncertainty">modelling uncertainty</Term> is
        lower.
      </>
    ),
  },
  {
    cue: "Adjusted",
    big: `${abs(one(f2.adjusted))} lower`,
    text: (
      <>
        To allow for the small accuracy gap that remains, slide the all-particle group along its own data path to the same accuracy. The gap
        shrinks, but it stays.
      </>
    ),
  },
];

export function Matched() {
  const [s, refs] = useStep(STEPS.length);
  const step = s as 0 | 1 | 2;
  const [text, setText] = useState(false);

  return (
    <article id="matched" aria-labelledby="matched-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <header className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <div>
          <p className="text-sm text-faint">Finding three</p>
          <h2 id="matched-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            Same accuracy, different robustness
          </h2>
          <div className="mt-6">
            <Chip kind="second" />
          </div>
        </div>
        <KeyNumber leaf={one(f2.model.diff)}>
          <p>points lower modelling uncertainty for the {c20}, at matched accuracy (± {one(f2.model.err).d}).</p>
          <p className="mt-3 border-t border-line pt-3 text-faint">
            Total uncertainty: {abs(one(f2.total.diff))} ± {one(f2.total.err).d} points lower. Reported, not tested.
          </p>
        </KeyNumber>
      </header>

      <div className="lede mt-14 max-w-2xl">
        <p>
          In the first test, a network that sees only the {c20}, trained on {setup.sizes[2].d} million jets, sorted about as well as one that sees
          every particle, trained on {setup.sizes[1].d} million. Yet it seemed less sensitive to the simulation. One training proves nothing, so we
          wrote new rules and trained {words(groups.c20_deciding.runs.length)} fresh copies of each.
        </p>
        <p>
          One caution from the start: the two set-ups differ in two ways, the particles they see and the amount of data they learned from.
        </p>
      </div>

      <div className="relative mt-16 flex flex-col md:mt-20 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div className="sticky top-14 z-10 -mx-5 bg-bg px-5 pb-6 pt-3 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_88%,transparent)] md:static md:[mask-image:none] md:order-2 md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <div className="md:sticky md:top-[calc(50svh-18.5rem)]">
            <MatchedChart step={step} />
          </div>
        </div>
        <ol className="relative md:order-1">
          {STEPS.map((s, i) => (
            <li
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-active={step === i}
              className="group flex min-h-[44svh] items-center py-8 md:min-h-[62svh]"
            >
              <div className="max-w-sm">
                <p className="flex items-center gap-2.5 text-xs text-faint">
                  <span aria-hidden="true" className="flex gap-1">
                    {STEPS.map((_, k) => (
                      <span key={k} className={`h-1 rounded-full transition-all duration-500 ease-out ${k === i ? "w-5 bg-accent" : "w-1.5 bg-line-strong"}`} />
                    ))}
                  </span>
                  {s.cue}
                </p>
                <p className="mt-4 font-mono text-[1.75rem] leading-none tracking-[-0.03em] text-faint transition-colors duration-500 ease-out group-data-[active=true]:text-fg md:text-[2rem]">
                  {s.big}
                </p>
                <p className="mt-4 text-lg leading-relaxed text-faint transition-colors duration-500 ease-out group-data-[active=true]:text-muted [&_strong]:font-medium [&_strong]:transition-colors [&_strong]:duration-500 group-data-[active=true]:[&_strong]:text-fg">
                  {s.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs leading-relaxed text-faint md:hidden">{CAPTION}</p>
      </div>

      <div className="mt-8 grid gap-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div className="lede">
          <p>
            For this pair, <strong>accuracy alone did not decide how much the tagger leaned on simulation.</strong> The second test confirmed it.
          </p>
        </div>
        <div className="flex gap-4 rounded-2xl border border-c20/25 bg-c20/[0.06] p-5 text-[15px] leading-relaxed">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="mt-0.5 shrink-0 text-c20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M9 2.5 16 15H2L9 2.5ZM9 7.5v3.5M9 13.2v.1" />
          </svg>
          <p className="text-muted">
            <strong className="font-medium text-fg">The two set-ups differ in two ways at once:</strong> one sees fewer particles, the other trained on
            less data. This compares the combined set-ups. It can&rsquo;t say which difference matters.
          </p>
        </div>
      </div>

      <section aria-labelledby="parts-h" className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div>
          <Chip kind="extra" />
          <h3 id="parts-h" className="mt-4 text-xl font-medium">Where the gap sits</h3>
          <p className="mt-3 max-w-sm leading-relaxed text-muted">
            Most parts of the uncertainty drop for the {c20}. Background hadronisation goes the other way.
          </p>
        </div>
        <GapChart rows={PARTS} label="Bar chart: modelling and detector parts of the uncertainty, hardest-20 set-up minus all-particle set-up" />
      </section>

      <div className="lede mt-14 max-w-2xl">
        <p>Taken together, the three tests say something about what &ldquo;better&rdquo; means for a tagger.</p>
      </div>

      <div className="mt-14 md:ml-[calc(5/12*100%+1.6rem)]">
        <Fold title="How we know">
          <p>
            The two first-test trainings that gave us the idea scored {runs["30f_c20_s0"].r50.d} and {runs["10f_s0"].r50.d} in background
            rejection, with modelling uncertainties of {story.hint_c20_model.d}% and {story.hint_all_model.d}%. We spotted the pattern after the fact.
            Those two are drawn hollow in the chart and left out of the test.
          </p>
          <p>
            &ldquo;Matched&rdquo; was defined before training: two accuracies count as matched if their gap is no more than twice its error. It means
            too close to tell apart, not identical.
          </p>
          <p>
            Three things had to hold: matched accuracy, modelling uncertainty lower by more than the threshold set in advance (
            {one(f2.model.threshold).d} points), and still lower after the adjustment. All three held.
          </p>
        </Fold>
        <Fold title="The fine print">
          <p>
            Split by jet momentum (an extra look, not planned), the {c20} set-up is lower in every one of the {words(explore.bins.length)} ranges,
            by {abs(one(bins[0]))} to {abs(one(bins.at(-1)!))} points. These errors leave out training noise, and above{" "}
            {explore.bins.find((b) => b.filled)!.lo.d} GeV (hatched) the signal part is filled in from lower momentum, so those ranges are not
            independent.
          </p>
          <div className="my-6">
            <GapChart rows={BINS} domain={[-12, 2]} label="Bar chart: modelling uncertainty difference in each jet-momentum range, hardest-20 minus all particles" />
          </div>
          <p>
            The adjustment is less firm than it looks (another extra look). Its slope was fixed in advance from two single trainings. The result
            would stop passing above a slope of about {explore.fail_slope.d}, and that slope&rsquo;s own error is about {explore.slope_err.d}, so the
            margin is thin. Less noisy estimates ({one(explore.slopes.five_vs_s0.slope).d} and {one(explore.slopes.five_vs_four.slope).d}) make the
            test easier to pass. The verdict uses the slope fixed in advance.
          </p>
          <p>
            A possible explanation: soft particles may carry details that <Term id="pythia">Pythia</Term> and{" "}
            <Term id="herwig">Herwig</Term> describe differently, so a network that never sees them leans less on that choice. Our data don&rsquo;t
            show this: training size changed too, and in the first test dropping only the very soft particles didn&rsquo;t lower modelling
            uncertainty (that network sat {one(h0.pulls.model.f002.diff).d} points above the path).
          </p>
        </Fold>
        <button
          type="button"
          aria-expanded={text}
          onClick={() => setText(!text)}
          className="mt-6 inline-flex h-9 items-center rounded-full border border-line px-4 text-sm text-muted transition-colors duration-200 hover:border-line-strong hover:text-fg"
        >
          {text ? "Hide the numbers" : "Read the chart as text"}
        </button>
        {text && (
          <div className="mt-4 overflow-x-auto text-sm tabular">
            <Table head={["Training", "Background rejection", "Modelling uncertainty (%)"]} rows={POINTS.map((p) => [p.title, pm(p.x, p.dx), pm(p.y, p.dy)])} />
          </div>
        )}
      </div>
    </article>
  );
}

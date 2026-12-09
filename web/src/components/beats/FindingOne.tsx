"use client";

import { useState } from "react";
import { Chip, Fold, KeyNumber, Term, useStep } from "@/components/kit";
import { CAPTION, DataPathChart, PATH, REDUCED } from "@/components/charts/DataPathChart";
import { Table } from "@/components/charts/chart";
import { R, abs, runs, words } from "@/lib/data";

const { h0, setup } = R;
const [small, , mid, big] = PATH.map((p) => runs[p.tag]);
const c20 = h0.pulls.model.c20;
// the largest of the six distances from the path, in units of its error
const worst = [...Object.values(h0.pulls.total), ...Object.values(h0.pulls.model)].reduce((a, b) => (b.pull.v > a.pull.v ? b : a)).pull;

const STEPS = [
  {
    key: small.r50.d,
    cue: `background rejection with ${setup.sizes[0].d} million jets`,
    text: (
      <>
        <strong>Start small.</strong> Trained on {setup.sizes[0].d} million jets, the network scores {small.r50.d} in{" "}
        <Term id="r50">background rejection</Term>. Its total uncertainty is {small.total.d}%.
      </>
    ),
  },
  {
    key: big.r50.d,
    cue: `with ${setup.sizes[3].d} million jets`,
    text: (
      <>
        <strong>Add data.</strong> Each step up in data sorts better. The uncertainty doesn&rsquo;t come down with it: {mid.total.d}% at{" "}
        {setup.sizes[2].d} million jets, {big.total.d}% at {setup.sizes[3].d} million.
      </>
    ),
  },
  {
    key: `${h0.threshold.d}×`,
    cue: "its own error: how far from the path counts as off it",
    text: (
      <>
        <strong>Take information away.</strong> {words(REDUCED.length).replace(/^./, (c) => c.toUpperCase())} networks saw less of each jet. We fixed in
        advance that one counts as off the path only beyond {h0.threshold.d} times its error. None was.
      </>
    ),
  },
  {
    key: words(R.atlas.length),
    cue: "published ATLAS taggers, for context",
    text: (
      <>
        <strong>ATLAS&rsquo;s own taggers, for scale.</strong> Among very different networks, the best sorter also carries the most
        uncertainty. They were measured without pairing, so they sit outside the test.
      </>
    ),
  },
];

export function FindingOne() {
  const [step, refs] = useStep(STEPS.length);
  const [text, setText] = useState(false);

  return (
    <article id="more-data" aria-labelledby="more-data-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <header className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <div>
          <p className="text-sm text-faint">Finding one</p>
          <h2 id="more-data-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            More data, better sorting, not more robust
          </h2>
          <div className="mt-6">
            <Chip kind="first" />
          </div>
        </div>
        <KeyNumber leaf={big.r50}>
          <p>
            background rejection with {setup.sizes[3].d} million training jets, up from {small.r50.d} with {setup.sizes[0].d} million.
          </p>
          <p className="mt-2 text-faint">
            Total uncertainty: {small.total.d}% then {big.total.d}%.
          </p>
        </KeyNumber>
      </header>

      <div className="relative mt-16 flex flex-col md:mt-20 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div className="sticky top-14 z-10 -mx-5 bg-bg px-5 pb-6 pt-3 md:static md:order-2 md:mx-0 md:bg-transparent md:p-0">
          <div className="md:sticky md:top-[calc(50svh-18rem)]">
            <DataPathChart step={step} />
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
              className="group flex min-h-[58svh] items-center py-10 md:min-h-[80svh]"
            >
              <div className="max-w-sm">
                <p className="flex flex-wrap items-baseline gap-x-3 md:block">
                  <span className="font-mono text-2xl text-faint transition-colors duration-500 ease-out group-data-[active=true]:text-fg md:block md:text-3xl" aria-hidden="true">
                    {s.key}
                  </span>
                  <span className="text-sm text-faint md:mt-1 md:block">{s.cue}</span>
                </p>
                <p className="mt-3 text-lg md:mt-5 leading-relaxed text-faint transition-colors duration-500 ease-out group-data-[active=true]:text-muted [&_strong]:font-medium [&_strong]:transition-colors [&_strong]:duration-500 group-data-[active=true]:[&_strong]:text-fg">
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
            <strong>More data bought accuracy, not robustness.</strong> The test did not reject the idea that robustness follows from{" "}
            <Term id="accuracy-only">accuracy alone</Term>, but it was a weak test.
          </p>
        </div>
        <div className="flex gap-4 rounded-2xl border border-c20/25 bg-c20/[0.06] p-5 text-[15px] leading-relaxed">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="mt-0.5 shrink-0 text-c20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M9 2.5 16 15H2L9 2.5ZM9 7.5v3.5M9 13.2v.1" />
          </svg>
          <p className="text-muted">
            <strong className="font-medium text-fg">The closest call was too close to tell.</strong> The network that sees only the {setup.hardest.d}{" "}
            hardest particles sat {abs(c20.diff)} points below the path in modelling uncertainty, about a fifth of its value. But its error was{" "}
            {c20.err.d} points, so this design could not resolve an effect that size.
          </p>
        </div>
      </div>

      <div className="mt-14 md:ml-[calc(5/12*100%+1.6rem)]">
        <Fold title="How we know">
          <p>
            <strong>The data path.</strong> One kind of network, the <Term id="pfn">particle flow network</Term>, trained on {setup.sizes[0].d},{" "}
            {setup.sizes[1].d}, {setup.sizes[2].d} and {setup.sizes[3].d} million jets. Between neighbouring points the path is a straight line against
            the logarithm of background rejection, fixed before any result was seen.
          </p>
          <p>
            <strong>The test.</strong> Each network with information taken away was compared with what the path predicts at its own accuracy,
            for total and for modelling uncertainty. That is six comparisons, so the bar was set at {h0.threshold.d} times the error rather than
            two. The largest distance was {worst.d} times its error.
          </p>
          <p>
            <strong>Why the errors are large.</strong> Most of the error is training noise, which we could only estimate from three{" "}
            <Term id="random-seed">repeat trainings</Term>. The path is also steep there, so a small wobble in accuracy moves the expected
            uncertainty a lot.
          </p>
        </Fold>
        <Fold title="The fine print">
          <p>
            <strong>ATLAS&rsquo;s points are context only.</strong> They are read from ATLAS&rsquo;s published figure, for different kinds of
            network, and ATLAS measured the detector parts without pairing jets. Compare the overall pattern, not single points. ATLAS published
            no modelling-only value per tagger. The figure puts ATLAS&rsquo;s particle flow network at {R.atlas[4].r50.d}, while ATLAS&rsquo;s
            table gives {R.repro.atlas_r50.d}; the reproduction check compares against the table.
          </p>
          <p>
            <strong>One training per point.</strong> Each point on the path is a single training. Finding two shows how much a single training
            can move, and that averaging repeat trainings keeps the path&rsquo;s direction.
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
            <Table
              head={["Network", "Background rejection", "Total uncertainty (%)", "Modelling uncertainty (%)"]}
              rows={[
                ...PATH.map((p) => [p.name, runs[p.tag].r50.d, runs[p.tag].total.d, runs[p.tag].model.d]),
                ...REDUCED.map((r) => [r.name, runs[r.tag].r50.d, runs[r.tag].total.d, runs[r.tag].model.d]),
                ...R.atlas.map((a) => [`ATLAS: ${a.name}`, a.r50.d, a.total.d, "not published"]),
              ]}
            />
          </div>
        )}
      </div>
    </article>
  );
}

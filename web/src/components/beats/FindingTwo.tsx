"use client";

import { useState } from "react";
import { Chip, Fold, KeyNumber, Term } from "@/components/kit";
import { COLAB, LAP, RATIOS, RetrainChart, SpreadRatios, where } from "@/components/charts/RetrainChart";
import { Table } from "@/components/charts/chart";
import { R, abs, pm, runs, words } from "@/lib/data";

const { f1, groups, setup, story } = R;
const five = groups.all_3M.runs;
const n = words(five.length);
// the first training at this size (the one on the data path) against the range of the other four
const others = five.slice(1).map((t) => runs[t].r50).sort((a, b) => a.v - b.v);

export function FindingTwo() {
  const [text, setText] = useState(false);

  return (
    <article id="retraining" aria-labelledby="retraining-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <header className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <div>
          <p className="text-sm text-faint">Finding two</p>
          <h2 id="retraining-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            Retraining changes things a lot
          </h2>
          <div className="mt-6">
            <Chip kind="followup" />
          </div>
        </div>
        <KeyNumber leaf={f1.R50.ratio}>
          Repeat trainings from new random starts spread about eight times more in accuracy than the measurement error alone.
        </KeyNumber>
      </header>

      <div className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-20 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-16">
        <div className="lede">
          <p>
            We trained the same network on the same {setup.sizes[2].d} million jets {n} times, changing only the{" "}
            <Term id="random-seed">random start</Term>. <strong>Accuracy landed far apart, while each measurement was sharp.</strong>
          </p>
        </div>
        <RetrainChart />
      </div>

      <div className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-28 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-16">
        <div className="lede">
          <p>
            <strong>The uncertainties move too.</strong> Total uncertainty spreads about twice its measurement error, so a gap between two single
            trainings can be training noise.
          </p>
        </div>
        <SpreadRatios />
      </div>

      <div className="mt-14 md:ml-[calc(5/12*100%+1.6rem)]">
        <Fold title="Laptop or cloud?">
          <p>
            {words(five.length - COLAB.length).replace(/^./, (c) => c.toUpperCase())} of the trainings ran on a laptop and {words(COLAB.length)} on
            Google Colab. <Term id="significance">No difference was detected</Term> in any number. The check is loose, though: an offset as large as{" "}
            {f1.R50.bound.d} in background rejection, {f1.total.bound.d} points in total uncertainty or {f1.model.bound.d} in modelling uncertainty
            could have gone unnoticed with {n} trainings. The measured accuracy offset was {pm(f1.R50.offset, f1.R50.offset_err)}.
          </p>
          <p>
            Rerunning one Colab training from the identical random start on the laptop moved accuracy by {abs(f1.R50.lap)} ± {f1.R50.lap_err.d},
            about as much as a fresh start, while total uncertainty moved by only {abs(f1.total.lap)} ± {f1.total.lap_err.d}. Our untested guess:
            tiny rounding differences between machines grow during training.
          </p>
        </Fold>
        <Fold title="Do luckier trainings cost robustness?">
          <div className="mb-3">
            <Chip kind="followup-descriptive" />
          </div>
          <p>
            Across the {n} trainings, the ones that happened to reach higher accuracy did not carry more uncertainty. If anything they carried
            less, but the trend is weak: about {story.luck_model.d} to {story.luck_total.d} times its own error. So training luck and more data
            push a network in different directions.
          </p>
          <p>
            It also shows how one training can mislead. The first training at this size, the one on the data path in finding one, was the least
            accurate of the {n} ({runs[five[0]].r50.d}, against {others[0].d} to {others.at(-1)!.d}).
          </p>
        </Fold>
        <Fold title="Averaging over repeat trainings">
          <div className="mb-3">
            <Chip kind="extra" />
          </div>
          <p>
            Averaged over repeat trainings, {setup.sizes[1].d} million jets give a background rejection of {story.avg_1M_r50.d} with{" "}
            {story.avg_1M_total.d}% total uncertainty, and {setup.sizes[2].d} million give {story.avg_3M_r50.d} with {story.avg_3M_total.d}%. The data
            path keeps its direction, but how steep it is between those points is not well known.
          </p>
        </Fold>
        <Fold title="The fine print">
          <p>
            <strong>For scale.</strong> ATLAS&rsquo;s own error for this network implies a spread of about {f1.atlas_sd_stat_removed.d} to{" "}
            {f1.atlas_sd_max.d} for one training. Ours is similar in size. That is not a test of agreement: ATLAS trained on {setup.sizes[3].d}{" "}
            million jets and we on {setup.sizes[2].d} million, and both spreads are uncertain themselves.
          </p>
          <p>
            <strong>Where measurement error wins.</strong> For extra radiation the ratio is {f1.scale.ratio.d}: retraining moves it less than its
            own measurement error. And {n} trainings give only a rough measure of any spread.
          </p>
        </Fold>
        <button
          type="button"
          aria-expanded={text}
          onClick={() => setText(!text)}
          className="mt-6 inline-flex h-9 items-center rounded-full border border-line px-4 text-sm text-muted transition-colors duration-200 hover:border-line-strong hover:text-fg"
        >
          {text ? "Hide the numbers" : "Read the charts as text"}
        </button>
        {text && (
          <div className="mt-4 space-y-6 overflow-x-auto text-sm tabular">
            <Table
              head={["Training", "Background rejection", "Total uncertainty (%)", "Modelling uncertainty (%)"]}
              rows={[...five, LAP].map((t) => [where(t), pm(runs[t].r50, runs[t].r50_boot), pm(runs[t].total, runs[t].total_boot), pm(runs[t].model, runs[t].model_boot)])}
            />
            <Table
              head={["Number", "Spread across trainings", "Measurement error", "Ratio"]}
              rows={RATIOS.map(([k, name]) => [name, f1[k].sd.d, f1[k].boot.d, f1[k].ratio.d])}
            />
          </div>
        )}
      </div>
    </article>
  );
}

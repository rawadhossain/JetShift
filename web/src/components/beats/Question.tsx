import { Fold, Term } from "@/components/kit";
import { Routes } from "@/components/beats/visuals/Routes";
import { R } from "@/lib/data";

const { atlas, setup } = R;
const best = atlas.find((t) => t.name === "ParticleNet")!;
const efn = atlas.find((t) => t.name === "EFN")!;

export function Question() {
  return (
    <section id="question" aria-labelledby="question-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <div className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-16">
        <div>
          <p className="text-sm text-faint">The question</p>
          <h2 id="question-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            Does it matter how a tagger got good?
          </h2>
        </div>
        <div className="lede">
          <p>
            ATLAS&rsquo;s {setup.atlas_year.d} study found that taggers that sort better tend to lean more on the simulation.
          </p>
          <p>We asked whether accuracy alone sets the robustness, or whether the route to that accuracy matters too.</p>
          <p>
            If accuracy alone decides, as the <Term id="accuracy-only">accuracy-only idea</Term> says, two taggers with the same accuracy should be
            equally robust however they got there.
          </p>
        </div>
      </div>

      <div className="mt-14 md:mt-20">
        <Routes />
      </div>

      <div className="mt-10 md:ml-[calc(7/12*100%+1.6rem)]">
        <Fold title="How we know">
          <p>
            In{" "}
            <a
              href="https://arxiv.org/abs/2407.20127"
              target="_blank"
              rel="noreferrer"
              className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              ATLAS&rsquo;s study
            </a>
            , the most accurate tagger let through one background jet in about <span className="text-accent">{best.r50_round.d}</span>, with an
            uncertainty of about <span className="text-accent">{best.total_round.d}%</span>. A simpler network let through one in about{" "}
            <span className="text-accent">{efn.r50_round.d}</span>, with about <span className="text-accent">{efn.total_round.d}%</span>.
          </p>
          <p>
            The drawing shows the two routes we compared: more training data with every particle, and only the{" "}
            <span className="text-accent">{setup.hardest.d}</span> hardest particles of each jet, given more training data than the all-particle
            network it was compared with.
          </p>
        </Fold>
      </div>
    </section>
  );
}

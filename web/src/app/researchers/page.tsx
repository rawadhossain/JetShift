import type { Metadata } from "next";
import { Fold } from "@/components/kit";
import { R, pm, runs } from "@/lib/data";
import { SITE, repoFile } from "@/site";

export const metadata: Metadata = {
  title: "For researchers",
  description: "Technical summary of JetShift: experimental setup, statistical controls, result tables, files and reproduction steps.",
};

const { setup, h0, f1, f2, f3 } = R;
const C = ({ children }: { children: React.ReactNode }) => (
  <code className="whitespace-nowrap rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.8em]">{children}</code>
);
const link = "text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";

const TERMINOLOGY: [string, React.ReactNode][] = [
  ["R50", "background rejection (1 / false-positive rate) at 50% top-tagging efficiency"],
  ["3f / 10f / 30f / 90f", setup.sizes.map((s) => `${s.d}M`).join(" / ") + " training jets"],
  ["c20", `only the ${setup.hardest.d} hardest constituents per jet`],
  ["noE", "no energy features"],
  ["f002", `constituents carrying at least ${setup.cut_pct.d}% of the jet's constituent pT sum`],
];

const FIRST: [string, string][] = [
  ["3f_s0", "All constituents"],
  ["10f_s0", "All constituents"],
  ["30f_s0", "All constituents"],
  ["90f_s0", "All constituents"],
  ["30f_noE_s0", "No energy (3M)"],
  ["30f_c20_s0", "Hardest 20 (3M)"],
  ["30f_f002_s0", "pT-fraction cut (3M)"],
];

const PULL_NAMES = { noE: "no energy", c20: "hardest 20", f002: "pT-fraction cut" } as const;

const F1_ROWS = Object.keys(f1).filter((k) => !k.startsWith("atlas")) as (keyof typeof f1)[];

const FILES: [string, string][] = [
  ["docs/NOTE.md", "the technical note"],
  ["docs/DECISIONS.md", "every decision, dated; D37 holds the results"],
  ["docs/FOLLOWUP.md", "the locked follow-up protocol"],
  ["docs/SPEC.md", "the plan and the pre-registered rules"],
  ["results/README.md", "the text logs, each mapped to its kind of result"],
  ["docs/figures", "the note's figures"],
  ["scripts/export_site_data.py", "builds this site's data from the logs"],
];

const REFS: [string, string][] = [
  [
    'ATLAS Collaboration, "Accuracy versus precision in boosted top tagging with the ATLAS detector", JINST 19 (2024) P08018, arXiv:2407.20127.',
    "https://arxiv.org/abs/2407.20127",
  ],
  [
    'ATLAS Collaboration, "ATLAS top tagging open data set with systematic uncertainties", CERN Open Data Portal (2024), record 80030, DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE.',
    SITE.doi,
  ],
  [
    'L. Favaro, T. Plehn, H. Qu and J. Spinner, "Virtues and Vices of Equivariant Transformers", arXiv:2608.02735 (2026).',
    "https://arxiv.org/abs/2608.02735",
  ],
  [
    'R. Gambhir, M. LeBlanc and Y. Zhou, "The Pareto Frontier of Resilient Jet Tagging", arXiv:2509.19431 (2025).',
    "https://arxiv.org/abs/2509.19431",
  ],
  [
    'M. Kumari and A. Sarkar, "Benchmarking Machine-Learning Top Taggers from JetClass to a Full-Simulation Z′→tt̄ Search: Transfer, Extrapolation, Sensitivity and Inference Cost", arXiv:2611.15274 (2026).',
    "https://arxiv.org/abs/2611.15274",
  ],
  [
    'F. Takahashi et al. (Particle Data Group), "Review of Particle Physics", Int. J. Mod. Phys. A 41, 2630011 (2026). Used for the glossary\'s top-quark and bottom-quark facts.',
    "https://pdg.lbl.gov",
  ],
];

// Copied verbatim from section 6 of docs/NOTE.md.
const REPRODUCE = `export DATA_DIR=/path/to/atlas_data
python src/download.py train_nominal 100      # likewise test_nominal, the variation sets and both ttbar sets
bash scripts/stage2.sh pfn_s2_30f_s0          # one run; tags are listed in the script
python src/predict.py pfn_s2_30f_s0           # scores test_nominal and every variation set
python src/unc_check.py pfn_s2_30f_s0 200     # components, noise floors, bootstrap
python src/paired.py pfn_s2_30f_s0 200        # paired detector components
python src/h0_test.py                         # rule 3, once all nine Stage 2 runs are evaluated
python src/followup.py                        # F1-F3
python src/explore.py > results/explore.log
python src/figures.py`;

const ENV = `Python 3.11, PyTorch 2.15.0, NumPy 2.4.6, SciPy 1.17.1, h5py 3.16.0, matplotlib 3.11.2
Computer: Lenovo Legion 7i (NVIDIA RTX 5070)
Google Colab: T4 GPUs for the 9M run and 3M seeds 1 and 2`;

const TOC: [string, string][] = [
  ["setup", "Experimental setup"],
  ["codes", "Terminology"],
  ["first-test", "Initial experiments"],
  ["f1", "Training variability"],
  ["f2", "Matched accuracy"],
  ["f3", "Accuracy vs. uncertainty"],
  ["files", "Project files"],
  ["reproduce", "Reproducing"],
  ["cite", "Cite the data"],
  ["references", "References"],
];

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mt-16 scroll-mt-24 first:mt-0 md:mt-20">
      <h2 id={`${id}-h`} className="font-display text-balance text-[1.75rem] leading-[1.1] md:text-4xl">
        {title}
      </h2>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4">{children}</div>
    </section>
  );
}

const Prose = ({ children }: { children: React.ReactNode }) => <p className="max-w-[40rem] leading-relaxed text-muted">{children}</p>;

// Tables scroll sideways on a phone; the hint says so. Numbers are mono so columns line up.
function Tbl({ head, rows, caption, mono }: { head: string[]; rows: React.ReactNode[][]; caption?: React.ReactNode; mono?: boolean }) {
  return (
    <figure>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className={`w-full min-w-[30rem] border-collapse text-left text-sm ${mono ? "whitespace-nowrap font-mono text-[0.8125rem] tabular-nums" : ""}`}>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap border-b border-line-strong px-4 py-3 font-medium text-fg">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line last:border-b-0">
                {r.map((c, j) => (
                  <td key={j} className={`px-4 py-2.5 align-top ${j ? "text-muted" : "text-fg"}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-faint md:hidden">Scroll sideways for the other columns.</p>
      {caption && <figcaption className="mt-3 max-w-[40rem] text-sm leading-relaxed text-faint">{caption}</figcaption>}
    </figure>
  );
}

const Code = ({ children, muted }: { children: string; muted?: boolean }) => (
  <pre
    className={`overflow-x-auto rounded-2xl border border-line bg-surface p-4 font-mono text-[0.8125rem] leading-relaxed ${muted ? "whitespace-pre-wrap text-muted" : "text-fg"}`}
  >
    <code>{children}</code>
  </pre>
);

export default function Researchers() {
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-28 sm:px-8 md:pt-40">
      <p className="text-sm text-faint">For researchers</p>
      <h1 className="mt-4 font-display text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">The technical summary</h1>
      <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted md:text-lg">
        A compact version of the full{" "}
        <a className={link} href={SITE.note}>
          technical note
        </a>
      </p>

      <nav aria-label="On this page" className="sticky top-14 z-20 -mx-5 mt-8 overflow-x-auto bg-bg/90 px-5 py-2 backdrop-blur lg:hidden">
        <ul className="flex w-max gap-2">
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex h-11 items-center whitespace-nowrap rounded-full border border-line px-4 text-sm text-muted">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-12 gap-16 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="sticky top-28 hidden self-start lg:block">
          <ul className="grid gap-1 border-l border-line">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted transition-colors hover:border-accent hover:text-fg"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 pb-8">
          <Block id="setup" title="Experimental setup">
            <div className="grid max-w-[40rem] gap-5">
              <div>
                <h3 className="text-sm font-medium text-fg">Model &amp; Training</h3>
                <p className="mt-1.5 leading-relaxed text-muted">
                  Particle flow network (PFN) matching ATLAS&rsquo;s {setup.atlas_year.d} study ({setup.params.d} parameters), trained with Adam,
                  batch {setup.batch.d}, strict single-precision arithmetic, early stopping with patience {setup.patience.d}, and a{" "}
                  {setup.cap.d}-million-jet cap. Each jet&rsquo;s loss is scaled by its training weight; systematic-variation sets are never used in
                  training.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-fg">Evaluation</h3>
                <p className="mt-1.5 leading-relaxed text-muted">
                  Training sets of {setup.sizes.map((s) => s.d).join(", ")} million jets from CERN Open Data record 80030. R50 and every uncertainty
                  are evaluated on the same {setup.test_jets.d} million nominal test jets.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-fg">Uncertainty Calculation</h3>
                <p className="mt-1.5 leading-relaxed text-muted">
                  Follows ATLAS&rsquo;s approximate procedure, verified against the official <C>calc.py</C> on fixed predictions, reporting cluster,
                  track, modelling, scale, and total uncertainty.
                </p>
              </div>
            </div>
            <div className="max-w-[40rem]">
              <Fold title="Statistical controls">
                <p>
                  Each component is the relative change in R50 with the working point re-chosen per sample, keeping the larger of up and down and
                  combining components in quadrature.
                </p>
                <p>
                  Three controls sit on top of the ATLAS procedure: noise floors from a random-halves null test, paired detector comparisons matching
                  jets by event number, label, transverse momentum and pseudorapidity, and a {setup.replicas.d}-replica joint bootstrap shared across
                  all compared models.
                </p>
                <p>
                  Test rules and their timestamps are recorded in <C>docs/DECISIONS.md</C> and Table 1 of the note, derived from repository history
                  and file timestamps; one researcher wrote the rules and ran the experiments.
                </p>
              </Fold>
            </div>
          </Block>

          <Block id="codes" title="Experiment terminology">
            <Tbl
              head={["Term", "Meaning"]}
              rows={TERMINOLOGY.map(([code, plain]) => [<C key={code}>{code}</C>, plain])}
            />
          </Block>

          <Block id="first-test" title="Initial experiments: data size and input information">
            <Tbl
              mono
              caption="Single training run per configuration. Values show R50 and uncertainties (1σ joint bootstrap)."
              head={["Run", "Configuration", "R50", "Total (%)", "Modelling (%)"]}
              rows={FIRST.map(([tag, what]) => [
                <C key={tag}>{tag}</C>,
                what,
                pm(runs[tag].r50, runs[tag].r50_boot),
                pm(runs[tag].total, runs[tag].total_boot),
                pm(runs[tag].model, runs[tag].model_boot),
              ])}
            />
            <Tbl
              mono
              caption={`Reduced-input runs compared against the all-constituent trend at matched R50 (pull = difference / combined error). Threshold: ${h0.threshold.d}; none exceeds it, so the accuracy-only baseline is not rejected.`}
              head={["Quantity", "Configuration", "R50", "Trend", "Difference", "Bootstrap", "Seed term", "Error", "Pull"]}
              rows={(["total", "model"] as const).flatMap((q) =>
                (["noE", "c20", "f002"] as const).map((b) => {
                  const p = h0.pulls[q][b];
                  return [q === "total" ? "Total" : "Modelling", PULL_NAMES[b], p.r50.d, p.trend.d, p.diff.d, p.boot.d, p.seed.d, p.err.d, p.pull.d];
                }),
              )}
            />
          </Block>

          <Block id="f1" title="Training variability at 3M jets">
            <Tbl
              mono
              caption="Five independent 3M-jet trainings. Seed s.d. measures variation across trained models, while Bootstrap measures statistical uncertainty of a single evaluation; also shown are the laptop-minus-Colab offset (with bound) and a same-seed laptop re-run."
              head={["Component", "Mean", "Seed s.d.", "Bootstrap", "Ratio", "Offset", "Bound", "Laptop re-run"]}
              rows={F1_ROWS.map((k) => {
                const c = f1[k] as typeof f1.R50;
                return [<C key={k}>{k}</C>, c.mean.d, c.sd.d, c.boot.d, c.ratio.d, pm(c.offset, c.offset_err), c.bound.d, pm(c.lap, c.lap_err)];
              })}
            />
          </Block>

          <Block id="f2" title="Comparing configurations at similar accuracy">
            <Tbl
              mono
              caption="Hardest-20 at 3M jets minus all-constituent at 1M jets (three deciding trainings per group; right column adds initial seed-0 runs for reference). Both input set and training size differ, so the gap is not attributed solely to particle removal."
              head={["", "Deciding trainings", "With seed-0 runs"]}
              rows={[
                ["R50, hardest 20", f2.r50.c20.d, f2.with_seed0.r50.c20.d],
                ["R50, all constituents", f2.r50.all.d, f2.with_seed0.r50.all.d],
                ["R50 difference", pm(f2.r50.diff, f2.r50.err), pm(f2.with_seed0.r50.diff, f2.with_seed0.r50.err)],
                ["Modelling difference (%)", pm(f2.model.diff, f2.model.err), pm(f2.with_seed0.model.diff, f2.with_seed0.model.err)],
                ["One-sided threshold", f2.model.threshold.d, "not applied"],
                ["Modelling, R50-adjusted", f2.adjusted.d, f2.with_seed0.adjusted.d],
                ["Total difference (%)", pm(f2.total.diff, f2.total.err), pm(f2.with_seed0.total.diff, f2.with_seed0.total.err)],
                ["Outcome", f2.outcome.d, "reported only"],
              ]}
            />
          </Block>

          <Block id="f3" title="Accuracy and uncertainty across training runs">
            <Tbl
              mono
              caption="Descriptive only (no pass/fail rule). Slope of uncertainty vs. ln(R50) across the five 3M runs compared with the all-constituent data-size trend."
              head={["Quantity", "Slope across runs", "Trend, 1M to 3M", "Trend, 3M to 9M"]}
              rows={(["total", "model"] as const).map((q) => [
                q === "total" ? "Total" : "Modelling",
                pm(f3[q].slope, f3[q].err),
                f3[q].a_1m_3m.d,
                f3[q].a_3m_9m.d,
              ])}
            />
            <Prose>
              Exploratory component-level and transverse-momentum-bin analyses are descriptive only and recorded in{" "}
              <a className={link} href={repoFile("results/explore.log")}>
                results/explore.log
              </a>
              .
            </Prose>
          </Block>

          <Block id="files" title="Project files and documentation">
            <ul className="grid max-w-[40rem] border-t border-line">
              {FILES.map(([path, what]) => (
                <li key={path} className="flex flex-col gap-1 border-b border-line py-3 sm:flex-row sm:items-baseline sm:gap-6">
                  <a href={repoFile(path)} className="font-mono text-sm text-accent hover:underline sm:w-72 sm:shrink-0">
                    {path}
                  </a>
                  <span className="text-sm text-muted">{what}</span>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="reproduce" title="Reproducing the experiments">
            <Prose>Run from the repository root (as in section six of the technical note):</Prose>
            <Code>{REPRODUCE}</Code>
            <Code muted>{ENV}</Code>
          </Block>

          <Block id="cite" title="Cite the data">
            <Prose>
              <cite className="not-italic">
                ATLAS Collaboration, &ldquo;ATLAS top tagging open data set with systematic uncertainties&rdquo;, CERN Open Data Portal (2024), record
                80030,{" "}
                <a className={link} href={SITE.doi}>
                  DOI:10.7483/OPENDATA.ATLAS.SOAY.LABE
                </a>
                .
              </cite>
            </Prose>
          </Block>

          <Block id="references" title="References">
            <ol className="grid max-w-[40rem] list-decimal gap-3 pl-6 text-sm leading-relaxed text-muted marker:font-mono marker:text-faint">
              {REFS.map(([text, url]) => (
                <li key={url}>
                  <cite className="not-italic">
                    <a href={url} className="hover:text-fg">
                      {text}
                    </a>
                  </cite>
                </li>
              ))}
            </ol>
          </Block>
        </div>
      </div>
    </div>
  );
}

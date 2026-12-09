import { Fold, Term } from "@/components/kit";
import { R, pm } from "@/lib/data";

const { repro, floor, setup, story } = R;

// jet pairs for the twins drawing: where each original sits, and how far its reprocessed copy drifts
const TWINS = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: 34 + i * 30, dx: [3, -4, 2, 5, -3, 4, -2][i] }));

function Item({ title, line, children }: { title: string; line: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="border-t border-line pt-8 md:border-t-0 md:px-8 md:pt-0 md:first:pl-0 md:last:pr-0">
      <div className="h-44">{children}</div>
      <h3 className="mt-8 text-lg font-medium leading-snug">{title}</h3>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">{line}</p>
    </li>
  );
}

export function Trust() {
  const bars = [
    { who: "Ours", v: repro.r50, e: repro.r50_err, color: "var(--all)" },
    { who: "ATLAS", v: repro.atlas_r50, e: repro.atlas_r50_err, color: "var(--atlas)" },
  ];
  return (
    <section id="trust" aria-labelledby="trust-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <header className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <div>
          <p className="text-sm text-faint">Before we believed anything</p>
          <h2 id="trust-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            Why the numbers hold
          </h2>
        </div>
        <div className="lede">
          <p>The differences in this story are small, and every measurement has noise. So these checks came first.</p>
        </div>
      </header>

      <ul className="mt-16 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
        <Item title="We matched ATLAS's published numbers" line={`Our copy of their network, trained on ${setup.sizes[3].d} million jets, landed within the error bars of their result.`}>
          <figure className="flex h-full flex-col justify-center gap-6" aria-label="Background rejection: ours beside ATLAS's published value">
            {bars.map((b) => (
              <div key={b.who}>
                <p className="flex justify-between text-sm">
                  <span className="text-muted">{b.who}</span>
                  <span className="font-mono text-xs tabular">{pm(b.v, b.e)}</span>
                </p>
                <div className="relative mt-2 h-3">
                  <div className="h-full rounded-full" style={{ width: `${b.v.v}%`, background: b.color }} />
                  <div aria-hidden="true" className="absolute -top-1.5 h-6 border-x border-fg/80" style={{ left: `${b.v.v - b.e.v}%`, width: `${2 * b.e.v}%` }}>
                    <div className="mt-[11px] h-px bg-fg/80" />
                  </div>
                </div>
              </div>
            ))}
            <figcaption className="text-xs text-faint">Background rejection, with one standard deviation</figcaption>
          </figure>
        </Item>

        <Item title="We measured how much uncertainty noise alone makes" line="Two random halves of the same jets still differ a little. No measured uncertainty can be trusted below that gap.">
          <figure className="flex h-full items-stretch gap-5" aria-label="Measured total uncertainty beside the uncertainty noise alone produces">
            <div className="relative w-16 rounded-t-xl border-t-2 border-all bg-all/20">
              <div className="absolute inset-x-0 bottom-0 bg-fg/80" style={{ height: `${(100 * floor.floor.v) / floor.total.v}%` }} />
            </div>
            <figcaption className="flex flex-col justify-between text-sm">
              <span>
                <span className="block text-muted">Measured</span>
                <span className="font-mono text-xs tabular">{floor.total.d}%</span>
              </span>
              <span>
                <span className="block text-muted">Noise alone</span>
                <span className="font-mono text-xs tabular">{pm(floor.floor, floor.floor_err)}%</span>
              </span>
            </figcaption>
          </figure>
        </Item>

        <Item title="We compared each jet with its own twin" line="Detector changes reprocess the same jets, so each changed jet can be set beside its original. Most of the sampling noise cancels.">
          <svg viewBox="0 0 240 176" preserveAspectRatio="xMinYMid meet" className="h-full w-full max-w-xs" aria-hidden="true">
            <text x={20} y={30} fontSize={11} fill="var(--faint)">each jet</text>
            {TWINS.map((t) => (
              <g key={t.x}>
                <line x1={t.x} y1={58} x2={t.x + t.dx} y2={118} stroke="var(--line-strong)" />
                <circle cx={t.x} cy={52} r={7} fill="var(--muted)" />
                <circle cx={t.x + t.dx} cy={124} r={7} fill="var(--bg)" stroke="var(--muted)" strokeWidth={1.6} />
              </g>
            ))}
            <text x={20} y={160} fontSize={11} fill="var(--faint)">its reprocessed twin</text>
          </svg>
        </Item>
      </ul>

      <dl className="mt-16 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6 text-sm text-faint" aria-label="What went into this">
        {[
          [story.trainings.d, "trainings in these results"],
          [`${setup.test_jets.d} million`, "test jets, the same every time"],
          [story.samples.d, "jet samples each network was scored on, nominal and varied"],
          [setup.replicas.d, "bootstrap resamples per network"],
        ].map(([n, what]) => (
          <div key={what} className="flex items-baseline gap-2">
            <dt className="font-mono text-fg tabular">{n}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-10 flex max-w-2xl gap-3 text-[15px] leading-relaxed text-muted">
        <svg width="16" height="16" viewBox="0 0 12 12" aria-hidden="true" className="mt-1 shrink-0 text-fg" fill="none" stroke="currentColor" strokeWidth="1.1">
          <rect x="2.2" y="5.2" width="7.6" height="5.4" rx="1.4" />
          <path d="M4 5.2V3.9a2 2 0 0 1 4 0v1.3" />
        </svg>
        <span>
          The test rules were <Term id="pre-registration">written down</Term> before the experiments ran.
        </span>
      </p>

      <div className="mt-10 max-w-2xl">
        <Fold title="How we know">
          <p>
            The reproduction&rsquo;s total uncertainty was {pm(repro.total, repro.total_err)}%, against {repro.atlas_total.d}% in
            ATLAS&rsquo;s published file. In {repro.bins_ok.d} of {repro.bins.d} jet-momentum ranges our values agreed within two error bars with
            values read by eye from ATLAS&rsquo;s figure. A second, simpler network did not reproduce ({repro.efn.d} against {repro.efn_atlas.d}),
            so it plays no part in any test.
          </p>
          <p>
            Each simulation change is measured on its own set of jets, so sampling alone fakes some uncertainty.
            We split one set into two random halves and treated one as if it were a changed simulation. What comes out is the{" "}
            <Term id="noise-floor">noise floor</Term>.
          </p>
          <p>
            Most detector changes are reprocessed copies of the same jets, which makes a{" "}
            <Term id="paired">paired comparison</Term> possible. When we compared networks with each other, we resampled them all with the same{" "}
            {setup.replicas.d} random draws (a joint <Term id="bootstrap">bootstrap</Term>), so noise they share cancels out.
          </p>
        </Fold>
      </div>
    </section>
  );
}

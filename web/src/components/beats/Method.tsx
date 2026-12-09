"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Fold, Term } from "@/components/kit";
import { Marker, type Shape } from "@/components/charts/chart";
import { Flow, INFO_COLOR, type Info } from "@/components/beats/visuals/Flow";
import { R } from "@/lib/data";

const { setup } = R;
const AT = 2; // what the network sees was only varied at this training size
const COUNT = [3, 6, 12, 24]; // jets in the stream for each training size: more data, denser stream

const INFO: { k: Info; label: string; shape: Shape; hint: string }[] = [
  { k: "all", label: "All particles", shape: "circle", hint: "Every particle, with its energy." },
  { k: "noE", label: "No energies", shape: "up", hint: "Where each particle is, but not how much energy it carries." },
  { k: "hard", label: `Hardest ${setup.hardest.d}`, shape: "diamond", hint: `Only the ${setup.hardest.d} most energetic particles of each jet.` },
  { k: "soft", label: "No very soft", shape: "down", hint: `Particles with less than ${setup.cut_pct.d}% of the jet’s momentum are left out.` },
];

const seg = (on: boolean) =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm transition-colors duration-200 ${
    on ? "bg-raised text-fg shadow-[inset_0_0_0_1.5px_var(--accent)]" : "text-muted hover:text-fg"
  }`;

function Control({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <p className="text-[15px] text-fg">{title}</p>
      <div className="mt-3">{children}</div>
      <p aria-live="polite" className="mt-2 max-w-xs text-sm text-muted">{hint}</p>
    </div>
  );
}

export function Method() {
  const [size, setSize] = useState(AT);
  const [info, setInfo] = useState<Info>("all");
  const [seed, setSeed] = useState(0);
  const now = INFO.find((o) => o.k === info)!;

  return (
    <section id="method" aria-labelledby="method-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <div className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-16">
        <div>
          <p className="text-sm text-faint">What we did</p>
          <h2 id="method-h" className="font-display mt-4 text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
            One network, three knobs
          </h2>
        </div>
        <div className="lede">
          <p>
            We used the same network every time: the <Term id="pfn">particle flow network</Term>, one of the taggers in ATLAS&rsquo;s study.
          </p>
          <p>We turned one knob at a time, and after each training measured accuracy and uncertainty on the same test jets.</p>
        </div>
      </div>

      <figure className="mt-14 md:mt-20">
        <Flow count={COUNT[size]} info={info} seed={seed} />
        <figcaption className="sr-only">
          {`Training on ${setup.sizes[size].d} million jets. The network sees: ${now.hint}`}
        </figcaption>
      </figure>

      <div className="mt-10 flex flex-wrap gap-x-14 gap-y-9">
        <Control title="Data" hint={`${setup.sizes[size].d} million simulated jets to learn from.`}>
          <div className="inline-flex rounded-full border border-line-strong p-1">
            {setup.sizes.map((s, i) => (
              <button
                key={s.d} type="button" aria-pressed={size === i} className={`${seg(size === i)} min-w-14 font-mono`}
                onClick={() => {
                  setSize(i);
                  if (i !== AT) setInfo("all");
                }}
              >
                {s.d}M<span className="sr-only"> jets</span>
              </button>
            ))}
          </div>
        </Control>

        <Control title="Information" hint={info === "all" ? now.hint : `${now.hint} Tried at ${setup.sizes[AT].d} million jets.`}>
          <div className="grid grid-cols-2 rounded-[1.5rem] border border-line-strong p-1 sm:inline-flex sm:rounded-full">
            {INFO.map((o) => (
              <button
                key={o.k} type="button" aria-pressed={info === o.k} className={seg(info === o.k)}
                onClick={() => {
                  setInfo(o.k);
                  if (o.k !== "all") setSize(AT);
                }}
              >
                <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true">
                  <Marker shape={o.shape} color={INFO_COLOR[o.k]} r={4} />
                </svg>
                {o.label}
              </button>
            ))}
          </div>
        </Control>

        <Control title="Random start" hint={seed ? "Same network, new starting weights." : "The weights a training starts from."}>
          <button
            type="button" onClick={() => setSeed(seed + 1)}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-line-strong px-5 text-sm text-fg transition-colors duration-200 hover:border-accent"
          >
            <motion.svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
              animate={{ rotate: seed * 180 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              <path d="M13 6.5A5.2 5.2 0 0 0 3.6 5M3 9.5A5.2 5.2 0 0 0 12.4 11M3.4 2.6v2.6H6M12.6 13.4v-2.6H10" />
            </motion.svg>
            Shuffle the start
          </button>
        </Control>
      </div>

      <div className="mt-14 md:ml-[calc(7/12*100%+1.6rem)]">
        <Fold title="How we know">
          <p>
            The network has {setup.params.d} parameters and looks at up to {setup.max_constituents.d} particles per jet. It treats each particle on its
            own, adds up what it learned, then decides.
          </p>
          <p>
            Each training stopped once accuracy on held-out jets had not improved for {setup.patience.d} passes through the data. Every jet&rsquo;s share
            of the training was scaled by the training weight that comes with the data.
          </p>
          <p>
            We changed what the network sees only at {setup.sizes[AT].d} million jets. Some set-ups were trained again from new{" "}
            <Term id="random-seed">random starts</Term>, to see how much the results move by chance.
          </p>
          <p>
            Accuracy and uncertainty were measured on the same {setup.test_jets.d} million test jets every time. The uncertainty follows the approximate
            procedure ATLAS published with the data. It is not a full physics-analysis uncertainty.
          </p>
        </Fold>
      </div>
    </section>
  );
}

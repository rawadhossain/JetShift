import { Fold, Term } from "@/components/kit";
import { Sorter } from "@/components/beats/visuals/Sorter";
import { R } from "@/lib/data";

const { facts, setup } = R;

export function Problem() {
  return (
    <section id="problem" aria-labelledby="problem-h" className="mx-auto max-w-[76rem] scroll-mt-14 px-5 pt-28 sm:px-8 md:pt-40">
      <p className="text-sm text-faint">The problem</p>
      <h2 id="problem-h" className="font-display mt-4 max-w-4xl text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">
        A tagger learns from simulation, then meets real data
      </h2>

      {/* on a phone: text, sorter, fold; wider: text and fold on the left, the sorter beside them */}
      <div className="mt-12 grid gap-12 md:mt-16 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-x-16 md:gap-y-10">
        <div className="lede">
          <p>
            A <Term id="top-tagger">top tagger</Term> looks at a <Term id="jet">jet</Term> and decides whether a top quark made it. It learns from{" "}
            <Term id="simulation">simulation</Term>, where every jet comes with the right answer.
          </p>
          <p>
            Real data differ from simulation a little. How much the tagger&rsquo;s answers move when the simulation changes is its{" "}
            <Term id="systematic-uncertainty">uncertainty</Term>. Lower means more robust.
          </p>
          <p>
            Try it: slide between two simulation recipes, like <Term id="pythia">Pythia</Term> and <Term id="herwig">Herwig</Term>.
          </p>
        </div>
        <div className="md:col-start-2 md:row-span-2 md:row-start-1">
          <Sorter />
        </div>
        <div>
          <Fold title="How we know">
            <p>
              The <Term id="lhc">LHC</Term> is a ring {facts.lhc_km.d} kilometres around. <Term id="atlas">ATLAS</Term>, one of its detectors, is{" "}
              {facts.atlas_length_m.d} metres long, {facts.atlas_diameter_m.d} metres across and weighs about {facts.atlas_tonnes.d} tonnes.
            </p>
            <p>
              A <Term id="top-quark">top quark</Term> weighs about {facts.top_mass_gev.d} <Term id="gev">GeV</Term> and decays almost at once. When it
              flies fast, its three decay products land close together as one wide jet with three cores. Jets from ordinary quarks and gluons usually have
              one core, and they are far more common.
            </p>
            <p>
              Simulation programs differ most in how a quark turns into a spray of particles. In {setup.atlas_year.d} ATLAS published open data with these
              differences built in, along with an approximate way to measure a tagger&rsquo;s uncertainty from them.
            </p>
          </Fold>
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE } from "@/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who made JetShift, why, and how.",
};

const link = "text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent";

// Placeholders: Rawad writes this text.
const Todo = ({ children }: { children: string }) => (
  <p className="max-w-[34rem] rounded-2xl border border-dashed border-line-strong px-5 py-4 text-[0.9375rem] leading-relaxed text-faint">{children}</p>
);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line pt-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-16">
      <h2 className="font-display text-2xl">{title}</h2>
      <div className="grid max-w-[34rem] gap-4 text-[1.0625rem] leading-relaxed text-muted md:text-lg">{children}</div>
    </section>
  );
}

export default function About() {
  notFound();
  return (
    <div className="mx-auto max-w-[76rem] px-5 pb-8 pt-28 sm:px-8 md:pt-40">
      <h1 className="font-display text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">About {SITE.name}</h1>
      <div className="mt-6 grid max-w-[34rem] gap-4 text-[1.0625rem] leading-relaxed text-muted md:text-lg">
        <p>An independent study of how machine-learning jet taggers depend on simulation, using ATLAS open data.</p>
        <p>{SITE.name} is a research project by {SITE.author}, Islamic University of Technology, Dhaka.</p>
        <Todo>[Rawad to write: two or three sentences on who you are and what you study.]</Todo>
      </div>

      <div className="mt-16 grid gap-12 md:mt-24 md:gap-16">
        <Section title="Why this project">
          <Todo>[Rawad to write: why you chose this question, what you wanted to learn, and what surprised you. Two short paragraphs.]</Todo>
        </Section>

        <Section title="How it was made">
          <p>
            The code was developed with the assistance of AI coding tools. All experimental design decisions, rules and results, with their dates, are
            documented in the project&rsquo;s <a className={link} href={`${SITE.repo}/blob/main/docs/DECISIONS.md`}>decision log</a>.
          </p>
        </Section>

        <Section title="What this is and is not">
          <p>This is an independent study using ATLAS Open Data. It is not an ATLAS result.</p>
          <p>
            Its uncertainties follow the approximate procedure ATLAS published with the dataset and are not physics-analysis uncertainties. Neither ATLAS
            nor CERN endorses this work.
          </p>
        </Section>

        <Section title="Data credit">
          <p>
            The data are from the ATLAS Collaboration, released on the CERN Open Data portal as record 80030 under a CC0 waiver.{" "}
            <a className={link} href={SITE.doi}>DOI link</a>.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            <a className={link} href={SITE.github}>GitHub</a>
            <span className="px-2 text-faint" aria-hidden="true">/</span>
            <a className={link} href={SITE.linkedin}>LinkedIn</a>
          </p>
        </Section>
      </div>
    </div>
  );
}

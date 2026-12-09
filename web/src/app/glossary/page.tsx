import type { Metadata } from "next";
import { GlossaryList } from "@/components/GlossaryList";

export const metadata: Metadata = {
  title: "Glossary",
  description: "Plain-language explanations of the physics, machine learning and statistics words used in the JetShift story.",
};

export default function Glossary() {
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-28 sm:px-8 md:pt-40">
      <p className="text-sm text-faint">Glossary</p>
      <h1 className="mt-4 font-display text-balance text-[2.25rem] leading-[1.04] sm:text-5xl lg:text-[3.75rem]">The words behind the story</h1>
      <p className="mt-6 max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted md:text-lg">
        Each word the story underlines, explained in a few plain sentences. Every entry has its own link.
      </p>
      <GlossaryList />
    </div>
  );
}

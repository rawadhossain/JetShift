"use client";

import { useEffect, useState } from "react";
import { GLOSSARY, THEMES } from "@/content/glossary";
import { ThemeIcon } from "@/components/pages/ThemeIcon";

const key = (term: string) => term.replace(/^The /, "");
const SORTED = [...GLOSSARY].sort((a, b) => key(a.term).localeCompare(key(b.term)));

export function GlossaryList() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = needle ? SORTED.filter((e) => `${e.term} ${e.text}`.toLowerCase().includes(needle)) : SORTED;
  const themes = THEMES.filter((t) => shown.some((e) => e.theme === t.id));

  // mark the theme nearest the top of the screen in the index
  useEffect(() => {
    const secs = THEMES.map((t) => document.getElementById(`theme-${t.id}`)).filter((s): s is HTMLElement => !!s);
    const io = new IntersectionObserver((hits) => hits.forEach((h) => h.isIntersecting && setActive(h.target.id.slice(6))), { rootMargin: "-15% 0px -75% 0px" });
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [needle]);

  const link = (id: string) => (id === active ? "text-fg" : "text-muted hover:text-fg");

  return (
    <div className="mt-12 md:mt-16">
      <label htmlFor="find" className="sr-only">Find a term</label>
      <input
        id="find"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Find a term"
        className="h-12 w-full max-w-md rounded-full border border-line bg-surface px-5 text-base placeholder:text-faint focus:border-line-strong"
      />
      <p aria-live="polite" className="sr-only">{needle ? `${shown.length} terms match` : ""}</p>

      <nav aria-label="Themes" hidden={!themes.length} className="sticky top-14 z-20 -mx-5 mt-5 overflow-x-auto bg-bg/90 px-5 py-2 backdrop-blur lg:hidden">
        <ul className="flex w-max gap-2">
          {themes.map((t) => (
            <li key={t.id}>
              <a href={`#theme-${t.id}`} className={`inline-flex h-11 items-center rounded-full border px-4 text-sm ${t.id === active ? "border-accent/60 text-fg" : "border-line text-muted"}`}>
                {t.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 gap-16 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Themes" className="sticky top-28 hidden self-start lg:block">
          <ul className="grid gap-1 border-l border-line">
            {themes.map((t) => (
              <li key={t.id}>
                <a
                  href={`#theme-${t.id}`}
                  className={`-ml-px block border-l py-1.5 pl-4 text-sm transition-colors ${t.id === active ? "border-accent" : "border-transparent"} ${link(t.id)}`}
                >
                  {t.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          {shown.length === 0 && <p className="text-muted">No term matches &ldquo;{q}&rdquo;.</p>}
          {themes.map((t) => (
            <section key={t.id} id={`theme-${t.id}`} aria-labelledby={`h-${t.id}`} className="scroll-mt-32 border-t border-line pt-8 pb-16 first:border-t-0 first:pt-0">
              <h2 id={`h-${t.id}`} className="flex items-center gap-3 font-display text-2xl sm:text-3xl">
                <span className="text-accent"><ThemeIcon id={t.id} /></span>
                {t.name}
              </h2>
              <dl className="mt-8 grid max-w-[40rem] gap-8">
                {shown.filter((e) => e.theme === t.id).map((e) => (
                  <div key={e.id} id={e.id} className="scroll-mt-32 border-l border-line py-1 pl-5 target:border-accent">
                    <dt className="font-medium">
                      <a href={`#${e.id}`} className="hover:text-accent">{e.term}</a>
                    </dt>
                    <dd className="mt-1.5 leading-relaxed text-muted">{e.text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

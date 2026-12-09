"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SITE } from "@/site";

const LINKS = [
  { href: "/#findings", label: "Findings" },
  { href: "/glossary/", label: "Glossary" },
  { href: "/researchers/", label: "For researchers" },
  // { href: "/about/", label: "About" },
];

export function Mark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" fill="none">
      <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M10 10l6-4.5M10 10l6.8 1.2M10 10l5.2 5" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setProgress(path === "/" && max > 0 ? scrollY / max : 0);
      setScrolled(scrollY > 8);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [path]);

  useEffect(() => setOpen(false), [path]);

  return (
    <header
      data-scrolled={scrolled || open}
      className="sticky top-0 z-40 border-b border-transparent transition-[background-color,border-color] duration-300 ease-out data-[scrolled=true]:border-line data-[scrolled=true]:bg-[var(--glass)] data-[scrolled=true]:backdrop-blur-xl"
    >
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-[76rem] items-center gap-1 px-5 sm:px-8">
        <Link href="/" className="mr-auto flex items-center gap-2.5 rounded-md text-[15px] font-medium">
          <Mark />
          {SITE.name}
        </Link>
        <ul className="hidden items-center md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={path === l.href ? "page" : undefined}
                className="rounded-full px-3.5 py-2 text-sm text-muted transition-colors duration-200 hover:text-fg aria-[current=page]:text-fg"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="-mr-2 grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-fg md:hidden"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 7h14M3 13h14" />}
          </svg>
        </button>
      </nav>
      {open && (
        <ul id="menu" className="px-5 pb-5 md:hidden">
          {LINKS.map((l) => (
            <li key={l.href} className="border-t border-line first:border-t-0">
              <Link href={l.href} className="block py-3.5 text-lg" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {path === "/" && (
        <div aria-hidden="true" className="absolute inset-x-0 -bottom-px h-px origin-left bg-accent/70" style={{ transform: `scaleX(${progress})` }} />
      )}
    </header>
  );
}

"use client";

// Small pieces the story reuses: a popover, the result-kind chip, glossary terms, key numbers and expanders.
import * as Popover from "@radix-ui/react-popover";
import NumberFlow from "@number-flow/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { ENTRY, firstSentence } from "@/content/glossary";
import type { Leaf } from "@/lib/data";

// Opens on click, tap or keyboard; on a mouse it also opens on hover.
function Pop({ trigger, children, className }: { trigger: React.ReactNode; children: React.ReactNode; className: string }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number>(undefined);
  const hover = (on: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(on), on ? 120 : 160);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={className} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={8}
          collisionPadding={12}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="pop z-50 w-[min(19rem,calc(100vw-24px))] rounded-2xl border border-line-strong bg-raised/95 p-4 text-sm leading-relaxed text-fg shadow-[0_12px_40px_rgb(0_0_0/0.45)] backdrop-blur-xl"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export type Kind = "first" | "followup" | "followup-descriptive" | "extra";

const KIND: Record<Kind, { label: string; locked: boolean; text: string }> = {
  first: { label: "Planned in advance", locked: true, text: "The rules for this test were written down before any accuracy or uncertainty was measured." },
  followup: { label: "Follow-up, planned in advance", locked: true, text: "Written after the first test, but before any of its trainings ran." },
  "followup-descriptive": { label: "Follow-up, descriptive", locked: true, text: "Planned before its trainings ran, and reported as a description, with no pass or fail rule." },
  extra: { label: "Extra look", locked: false, text: "Not planned in advance. Useful for understanding, not for deciding anything." },
};

export function Chip({ kind }: { kind: Kind }) {
  const { label, locked, text } = KIND[kind];
  return (
    <Pop
      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line px-3 text-xs text-muted transition-colors duration-200 hover:border-line-strong hover:text-fg"
      trigger={
        <>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
            {locked ? (
              <>
                <rect x="2.2" y="5.2" width="7.6" height="5.4" rx="1.4" />
                <path d="M4 5.2V3.9a2 2 0 0 1 4 0v1.3" />
              </>
            ) : (
              <>
                <circle cx="5.2" cy="5.2" r="3.1" />
                <path d="M7.5 7.5l2.4 2.4" strokeLinecap="round" />
              </>
            )}
          </svg>
          {label}<span className="sr-only">, what this means</span>
        </>
      }
    >
      <p className="font-medium">{label}</p>
      <p className="mt-1 text-muted">{text}</p>
    </Pop>
  );
}

// A word with a short explanation from the glossary.
export function Term({ id, children }: { id: string; children: React.ReactNode }) {
  const e = ENTRY[id];
  if (!e) throw new Error(`no glossary entry "${id}"`);
  return (
    <Pop
      className="cursor-help rounded-sm text-left text-inherit underline decoration-faint/70 decoration-dotted decoration-1 underline-offset-[5px] transition-colors duration-200 hover:decoration-accent"
      trigger={<>{children}<span className="sr-only">, explain</span></>}
    >
      <p className="font-medium">{e.term}</p>
      <p className="mt-1 text-muted">{firstSentence(e.text)}</p>
      <Link href={`/glossary/#${id}`} className="mt-2 inline-block text-xs text-accent hover:underline">
        More in the glossary
      </Link>
    </Pop>
  );
}

// A big number (its size, without sign) that counts up once it scrolls into view. Screen readers and the
// number check get the leaf's own display string; the animated digits are decoration.
export function KeyNumber({ leaf, children }: { leaf: Leaf; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const size = Math.abs(leaf.v);
  const [value, setValue] = useState(size);
  const places = leaf.d.split(".")[1]?.length ?? 0;
  useEffect(() => setValue(0), []);
  useEffect(() => {
    if (seen) setValue(size);
  }, [seen, size]);
  return (
    <div ref={ref}>
      <p className="font-display tabular text-[4rem] leading-none text-fg sm:text-[5.5rem]" data-nocheck="" aria-hidden="true">
        <NumberFlow value={value} locales="en-US" format={{ minimumFractionDigits: places, maximumFractionDigits: places }} spinTiming={{ duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }} />
      </p>
      <p className="sr-only">{leaf.d.replace("−", "")}</p>
      <div className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

// Folded detail: opens as a translucent floating card over the section so it never pushes layout down.
// Auto-closes once its trigger scrolls out of view so the user can keep reading without manually dismissing it.
export function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !box.current) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) seen = true;
      else if (seen) setOpen(false);
    });
    io.observe(box.current);
    return () => io.disconnect();
  }, [open]);

  return (
    <div ref={box} className="border-t border-line last:border-b">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger className="group flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-[15px] transition-colors duration-200 hover:text-accent data-[state=open]:text-accent">
          <span className="flex items-center gap-2.5">
            <span>{title}</span>
          </span>
          <svg
            className={`shrink-0 text-faint transition-[transform,color] duration-300 ease-out group-hover:text-accent group-data-[state=open]:text-accent ${open ? "rotate-90" : ""}`}
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="start"
            sideOffset={10}
            collisionPadding={16}
            className="pop z-50 flex max-h-[min(68vh,32rem)] w-[min(36rem,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-line-strong bg-[rgb(17_21_30_/_0.82)] text-[15px] leading-relaxed text-muted shadow-[0_24px_64px_rgb(0_0_0_/_0.65),0_0_0_1px_rgb(255_255_255_/_0.05)_inset] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line/80 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                <span className="text-sm font-medium text-fg">{title}</span>
              </div>
              <Popover.Close
                aria-label={`Minimize ${title}`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-accent/60 hover:text-accent"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M2.5 6h7" />
                </svg>
              </Popover.Close>
            </div>
            <div className="space-y-3 overflow-y-auto px-5 py-4 [&_strong]:font-medium [&_strong]:text-fg">{children}</div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

// Which step's text sits at the reading line: the middle of the screen, or lower down on a phone,
// where the chart is pinned to the top half.
export function useStep(count: number) {
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const line = matchMedia("(min-width: 768px)").matches ? 50 : 72;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setStep(refs.current.indexOf(e.target as HTMLLIElement))),
      { rootMargin: `-${line}% 0px -${99 - line}% 0px` },
    );
    refs.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return [step, refs] as const;
}

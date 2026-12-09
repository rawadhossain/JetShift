import Link from "next/link";
import { Mark } from "./Nav";
import { SITE } from "@/site";

const LINKS = [
  { href: SITE.note, label: "Technical note" },
  { href: SITE.repo, label: "Code" },
  { href: SITE.dataset, label: "Dataset" },
  { href: "/glossary/", label: "Glossary" },
  // { href: "/about/", label: "About" },
];

export function Footer() {
  return (
    <footer className="mt-14 border-t border-line">
      <div className="mx-auto max-w-[76rem] px-5 pb-10 pt-12 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-md text-[15px] font-medium">
              <Mark />
              {SITE.name}
            </Link>

          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {LINKS.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="text-muted transition-colors duration-200 hover:text-accent">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

// One small line icon per glossary theme. Drawn by hand on a 24 grid, no digits shown.
const PATHS: Record<string, React.ReactNode> = {
  collider: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8M12 8v8" />
      <circle cx="12" cy="12" r="1.6" />
    </>
  ),
  particles: (
    <>
      <circle cx="5" cy="19" r="1.6" />
      <path d="M6.5 17.5C9 13 9 8 7 4M7 18.5C11 16 15 13 20 12M7.5 19c4 .5 8 .5 12-2" />
    </>
  ),
  detector: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5.5" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    </>
  ),
  simulation: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="9" cy="9" r="1" />
      <circle cx="15" cy="15" r="1" />
      <circle cx="15" cy="9" r="1" />
      <circle cx="9" cy="15" r="1" />
    </>
  ),
  "machine-learning": (
    <>
      <circle cx="5" cy="6" r="1.7" />
      <circle cx="5" cy="18" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="7" r="1.7" />
      <circle cx="19" cy="17" r="1.7" />
      <path d="M6.6 6.8l4 4.2M6.6 17.2l4-4.2M13.6 11.2l3.9-3.3M13.6 12.8l3.9 3.3" />
    </>
  ),
  statistics: (
    <>
      <path d="M3 19h18" />
      <path d="M3.5 19c3 0 4-13 8.5-13s5.5 13 8.5 13" />
      <path d="M12 6v13" strokeDasharray="2 2.5" />
    </>
  ),
};

export function ThemeIcon({ id, size = 22 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[id]}
    </svg>
  );
}

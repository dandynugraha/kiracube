// Set ikon stroke ala SF Symbols — pengganti emoji di seluruh UI.
// Pakai: <Icon name="camera" className="h-5 w-5 text-secondary" />

const PATHS: Record<string, React.ReactNode> = {
  chevronLeft: <path d="M15 5l-7 7 7 7" />,
  chevronRight: <path d="M9 5l7 7-7 7" />,
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </>
  ),
  camera: (
    <>
      <rect x="3" y="6.5" width="18" height="13.5" rx="3.5" />
      <circle cx="12" cy="13" r="4" />
      <path d="M8.5 6.5 10 4h4l1.5 2.5" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.4-3.8 4.6-5.4 7.5-5.4s6.1 1.6 7.5 5.4" />
    </>
  ),
  star: (
    <path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" />
  ),
  flame: (
    <path d="M12 3c.6 3-.8 4.6-2.2 6.2C8.3 10.9 7 12.4 7 15a5 5 0 0 0 10 0c0-1.8-.7-3.2-1.6-4.5-.4 1-.9 1.6-1.8 2.2.3-3.4-.3-7-1.6-9.7z" />
  ),
  bell: (
    <>
      <path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="11" width="13" height="9" rx="2.5" />
      <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  play: <path d="M8 5.5v13l11-6.5z" />,
  code: (
    <>
      <path d="M8.5 6 3.5 12l5 6" />
      <path d="m15.5 6 5 6-5 6" />
    </>
  ),
  cube: (
    <>
      <path d="M12 2.5 21 7.5v9l-9 5-9-5v-9z" />
      <path d="M12 12.5 21 7.5" />
      <path d="M12 12.5 3 7.5" />
      <path d="M12 12.5v9" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v6a4 4 0 0 1-8 0z" />
      <path d="M8 5.5H4.5v1A3.5 3.5 0 0 0 8 10" />
      <path d="M16 5.5h3.5v1A3.5 3.5 0 0 1 16 10" />
      <path d="M12 14v3.5" />
      <path d="M8.5 20.5h7" />
      <path d="M12 17.5v3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c1.2-3.2 3.9-4.5 6.5-4.5s5.3 1.3 6.5 4.5" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.6" />
      <path d="M17.5 15.7c2 .6 3.4 1.9 4 4.3" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z" />
      <path d="M4 18.5V21" />
      <path d="M8 7.5h8" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.8 2" />
      <path d="M9.5 2.5h5" />
    </>
  ),
  share: (
    <>
      <path d="M12 3v12" />
      <path d="M8 6.5 12 3l4 3.5" />
      <path d="M5.5 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="M8 11.5 12 15l4-3.5" />
      <path d="M4 18.5h16" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <path d="M13.5 13.5h3v3h-3z" />
      <path d="M20 14v6h-6" />
    </>
  ),
  bolt: <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z" />,
  medal: (
    <>
      <circle cx="12" cy="14.5" r="5.5" />
      <path d="M12 12.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" />
      <path d="M8.5 9.5 6 3h4l2 4.5L14 3h4l-2.5 6.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.5-5.8" />
      <path d="M20 3v4h-4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m4.5 7.5 7.5 6 7.5-6" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
    </>
  ),
  logout: (
    <>
      <path d="M13.5 3.5H6A1.5 1.5 0 0 0 4.5 5v14A1.5 1.5 0 0 0 6 20.5h7.5" />
      <path d="M10 12h10" />
      <path d="M16.5 8.5 20 12l-3.5 3.5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.2l-1.8-5.6L4.5 10.8 10.2 9z" />
      <path d="M19 3.5v3M17.5 5h3" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />
    </>
  ),
  doc: (
    <>
      <path d="M6 3.5h8L19 8.5V20.5A1.5 1.5 0 0 1 17.5 22h-11A1.5 1.5 0 0 1 5 20.5v-15A1.5 1.5 0 0 1 6.5 3.5z" />
      <path d="M14 3.5v5h5" />
    </>
  ),
};

export default function Icon({
  name,
  className = "h-5 w-5",
  filled = false,
  strokeWidth = 1.8,
}: {
  name: keyof typeof PATHS | string;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[name] ?? null}
    </svg>
  );
}

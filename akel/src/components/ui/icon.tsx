const PATHS = {
  search: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.3-1.7L17 17",
  menu: "M3 6h14M3 10h14M3 14h14",
  close: "m5 5 10 10M15 5 5 15",
  arrow: "M4 10h12m-5-5 5 5-5 5",
  external: "M7 5h8v8M15 5 5 15",
  download: "M10 3v9m-4-4 4 4 4-4M4 16h12",
  upload: "M10 13V4M6 8l4-4 4 4M4 16h12",
  filter: "M3 5h14M6 10h8M9 15h2",
  check: "m4 10.5 4 4 8-9",
  differs: "M4 7.5h12M4 12.5h12M13 3.5 7 16.5",
  unknown: "M6.5 7.3a3.5 3.5 0 1 1 5.2 3c-1.1.7-1.7 1.2-1.7 2.4M10 16v.1",
  equal: "M4 7.5h12M4 12.5h12",
  book: "M4 4h5a1.5 1.5 0 0 1 1 1.5V17a2 2 0 0 0-1.5-1H4V4Zm12 0h-5a1.5 1.5 0 0 0-1 1.5V17a2 2 0 0 1 1.5-1H16V4Z",
  alert: "M10 4v7.5M10 15.5v.1",
  sort: "m6.5 8 3.5-3.5L13.5 8M6.5 12l3.5 3.5 3.5-3.5",
  up: "M10 16V4m-4 4 4-4 4 4",
  down: "M10 4v12m-4-4 4 4 4-4",
  file: "M5 3h6l4 4v10H5V3Zm6 0v4h4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}

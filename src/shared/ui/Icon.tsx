import type { SVGProps } from 'react'

const paths = {
  book: (
    <>
      <path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v12a3 3 0 0 0-3-3H4z" />
      <path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v12a3 3 0 0 1 3-3h5z" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M12 17v3m-4 0h8" />
    </>
  ),
  activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 8h8M8 12h2m4 0h2m-8 4h2m4 0h2" />
    </>
  ),
  atom: (
    <>
      <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  landmark: (
    <>
      <path d="m3 8 9-5 9 5H3zm2 12h14M7 11v6m5-6v6m5-6v6M3 21h18" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="5" width="14" height="16" rx="2" />
      <rect x="9" y="3" width="6" height="4" rx="1" fill="none" />
      <path d="m8 13 2 2 5-5M8 18h8" />
    </>
  ),
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  chart: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8 16v-4m4 4V8m4 8v-6" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h1M4 12h1M4 18h1" />
    </>
  ),
  settings: (
    <>
      <path
        d="M10.3 3h3.4l.6 2.5 1.6.9 2.5-.7 1.7 2.9-1.8 1.8v1.9l1.8 1.8-1.7 2.9-2.5-.7-1.6.9-.6 2.5h-3.4l-.6-2.5-1.6-.9-2.5.7-1.7-2.9 1.8-1.8v-1.9L3.9 8.6l1.7-2.9 2.5.7 1.6-.9z"
        transform="translate(0 .65)"
      />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  play: <path d="m8 5 12 7-12 7z" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  left: <path d="M19 12H5m6 6-6-6 6-6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </>
  ),
} as const
export type IconName = keyof typeof paths
export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}

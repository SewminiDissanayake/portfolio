// Grease-pencil mark — the red china-marker loop photographers draw on a contact sheet
// around the frames they pick. It draws itself when `on` is true, or (with `hover`)
// when the parent `.group` is hovered / keyboard-focused.

const LOOP = 'M 34 16 C 78 2, 168 6, 189 32 C 206 56, 176 90, 106 94 C 46 98, 6 80, 10 50 C 13 24, 52 8, 104 7 C 136 6, 156 10, 170 16'

export default function Mark({ on = false, hover = false, className = '', width = 3 }) {
  return (
    <svg
      className={`mark pointer-events-none absolute overflow-visible ${on ? 'is-on' : ''} ${hover ? 'on-hover' : ''} ${className}`}
      viewBox="0 0 200 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path d={LOOP} pathLength="1" fill="none" stroke="var(--color-grease)" strokeWidth={width} strokeLinecap="round" vectorEffect="non-scaling-stroke" filter="url(#grease)" />
    </svg>
  )
}

// one shared texture filter so the line looks waxy, not vector-perfect
export function GreaseFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="grease">
        <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="1" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="1.1" />
      </filter>
    </svg>
  )
}

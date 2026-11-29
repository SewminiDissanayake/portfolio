import { useEffect, useState } from 'react'
import { PAGES } from '../data/pages'
import { WORKS } from '../data/works'
import IslandMap3D from './IslandMap3D'
import EventStory from './EventStory'
import Magnetic from './Magnetic'

const base = import.meta.env.BASE_URL

// Aerial projects that have GPS coordinates become pins on the map (north → south)
const FLIGHTS = WORKS.filter((w) => w.category === 'Aerial' && w.gps).sort((a, b) => b.gps[0] - a.gps[0])

const fmt = (n, pos, neg) => `${pos && n >= 0 ? pos : neg} ${Math.abs(n).toFixed(4)}°`

export default function Aerial() {
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true) // auto-tour until the visitor picks a flight
  const [overview, setOverview] = useState(true) // whole-island view between flights
  const [story, setStory] = useState(null)

  // auto tour: whole island → flight 1 → flight 2 → … → whole island …
  useEffect(() => {
    if (!auto || !FLIGHTS.length) return
    const id = setInterval(() => {
      setOverview((ov) => {
        if (ov) return false // fly in to the current flight
        setActive((a) => {
          if (a + 1 >= FLIGHTS.length) { setOverview(true); return 0 }
          return a + 1
        })
        return false
      })
    }, 4500)
    return () => clearInterval(id)
  }, [auto])

  if (!FLIGHTS.length) return null
  const f = FLIGHTS[active]
  const choose = (i) => {
    setAuto(false)
    setOverview(false)
    setActive(i)
  }

  return (
    <section id="aerial" className="relative overflow-hidden bg-[radial-gradient(ellipse_80%_70%_at_70%_40%,#f1f4ea_0%,#dfe6d6_55%,#cdd7c2_100%)]">
      {/* this section's own green palette: "paper" = text colour here, "accent" = forest green */}
      <div className="relative px-6 py-24 text-paper md:px-12 md:py-32" style={{ '--color-paper': '#1f2d22', '--color-accent': '#4f7a4f' }}>
      {/* faint contour lines in the background */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background:repeating-radial-gradient(circle_at_70%_45%,transparent_0_22px,#4f7a4f_23px,transparent_24px)]" />

      <div className="relative grid gap-14 md:grid-cols-12 md:gap-10">
        {/* ── left: text, flight list, telemetry, preview */}
        <div className="md:col-span-5">
          <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.3em] text-paper/70">
            <span className="h-2 w-2 rounded-full bg-accent" /> {PAGES.aerial.eyebrow}
          </p>
          <h2 className="mt-5 text-5xl font-extrabold leading-[0.95] tracking-[-0.04em] md:text-7xl">
            {PAGES.aerial.title} <em className="font-display font-medium italic text-accent">{PAGES.aerial.italic}</em>
          </h2>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-paper/60">
            {PAGES.aerial.intro}
          </p>

          {/* flight log */}
          <ol className="mt-10 divide-y divide-paper/10 border-y border-paper/10">
            {FLIGHTS.map((fl, i) => (
              <li key={fl.id}>
                <button
                  onClick={() => choose(i)}
                  className={`flex w-full items-center justify-between gap-4 py-4 text-left font-mono text-[11px] tracking-[0.2em] transition-colors ${i === active ? 'text-accent' : 'text-paper/60 hover:text-paper'}`}
                >
                  <span>
                    <span className="mr-3 text-paper/35">FL-{String(i + 1).padStart(2, '0')}</span>
                    {fl.location.toUpperCase()}
                  </span>
                  <span className="text-paper/35">{fl.altitude ? `${fl.altitude} M` : ''} {i === active ? '◉' : '○'}</span>
                </button>
              </li>
            ))}
          </ol>

          {/* preview card for the active flight */}
          <div key={f.id} className="lightbox-in mt-8 overflow-hidden border border-paper/15 bg-white/60 shadow-[0_20px_40px_-20px_rgba(31,45,34,0.4)]">
            <div className="relative aspect-[16/10]">
              <img src={`${base}${f.image}`} alt={f.title} className="h-full w-full object-cover" />
              {/* drone camera HUD over the photo */}
              <div className="pointer-events-none absolute inset-3 font-mono text-[9px] tracking-[0.2em] text-white/85">
                <span className="absolute left-0 top-0 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5484d]" /> REC · 4K
                </span>
                <span className="absolute right-0 top-0">ALT {f.altitude ?? '—'}M</span>
                <span className="absolute bottom-0 left-0">{fmt(f.gps[0], 'N', 'S')} · {fmt(f.gps[1], 'E', 'W')}</span>
                <span className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 border border-white/60" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-mono text-[9px] tracking-[0.3em] text-accent">{f.location.toUpperCase()} · {f.year}</p>
                <h3 className="mt-1 text-xl font-extrabold tracking-[-0.02em]">{f.title}</h3>
              </div>
              <Magnetic strength={0.2}>
                <button onClick={() => setStory(active)} className="whitespace-nowrap rounded-full bg-paper px-5 py-2.5 font-mono text-[10px] tracking-[0.2em] text-[#f1f4ea] hover:bg-accent">
                  OPEN STORY →
                </button>
              </Magnetic>
            </div>
          </div>
        </div>

        {/* ── right: the map */}
        <div className="relative md:col-span-7">
          <IslandMap3D flights={FLIGHTS} active={active} onPick={choose} overview={overview} />
          <div className="mt-3 flex justify-between font-mono text-[10px] tracking-[0.2em] text-paper/50">
            <span>TAP A PIN TO FLY THERE</span>
            <button onClick={() => { setAuto(false); setOverview(true) }} className="hover:text-accent">⤢ WHOLE ISLAND</button>
          </div>

          {/* telemetry strip under the map */}
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-paper/15 pt-4 font-mono text-[10px] tracking-[0.2em]">
            <div><p className="text-paper/40">LAT</p><p className="mt-1">{fmt(f.gps[0], 'N', 'S')}</p></div>
            <div><p className="text-paper/40">LNG</p><p className="mt-1">{fmt(f.gps[1], 'E', 'W')}</p></div>
            <div><p className="text-paper/40">FLIGHTS</p><p className="mt-1">{String(FLIGHTS.length).padStart(2, '0')}</p></div>
          </div>
        </div>
      </div>

      </div>

      {story !== null && (
        <EventStory work={FLIGHTS[story]} onClose={() => setStory(null)} onNext={() => setStory((story + 1) % FLIGHTS.length)} />
      )}
    </section>
  )
}

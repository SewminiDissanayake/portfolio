import { useEffect, useRef, useState } from 'react'
import { PAGES } from '../data/pages'

const base = import.meta.env.BASE_URL

// ───────────────────────────── floating live reactions (like a Facebook Live)
const EMOJI = ['❤️', '👍', '😮', '🔥', '👏', '😍']
export function Reactions({ burst = 0 }) {
  const [items, setItems] = useState([])
  const id = useRef(0)
  const add = (n = 1) => {
    const now = []
    for (let i = 0; i < n; i++) {
      id.current++
      now.push({ id: id.current, e: EMOJI[Math.floor(Math.random() * EMOJI.length)], x: Math.random() * 40, d: 2.2 + Math.random() * 1.4, s: 0.8 + Math.random() * 0.7 })
    }
    setItems((list) => [...list, ...now].slice(-24))
  }
  // a steady trickle…
  useEffect(() => {
    const t = setInterval(() => add(1), 900)
    return () => clearInterval(t)
  }, [])
  // …and a burst when the visitor taps the screen
  useEffect(() => {
    if (burst) add(7)
  }, [burst])
  return (
    <div className="pointer-events-none absolute bottom-16 right-4 top-12 w-20 overflow-hidden md:w-24">
      {items.map((r) => (
        <span
          key={r.id}
          className="reaction absolute bottom-0"
          style={{ right: `${r.x}%`, fontSize: `${r.s * 22}px`, animationDuration: `${r.d}s` }}
          onAnimationEnd={() => setItems((list) => list.filter((x) => x.id !== r.id))}
        >
          {r.e}
        </span>
      ))}
    </div>
  )
}

// ───────────────────────────── audio level meters (L / R) for the switcher panel
export function AudioMeters() {
  return (
    <div className="flex h-10 items-end gap-1" aria-hidden>
      {['L', 'R'].map((ch, i) => (
        <div key={ch} className="flex flex-col items-center gap-0.5">
          <div className="relative h-8 w-2 overflow-hidden rounded-[2px] bg-paper/10">
            <span className="vu absolute inset-x-0 bottom-0 rounded-[2px]" style={{ animationDelay: `${i * -0.37}s`, animationDuration: `${0.9 + i * 0.23}s` }} />
          </div>
          <span className="font-mono text-[7px] text-paper/40">{ch}</span>
        </div>
      ))}
    </div>
  )
}

// ───────────────────────────── coverage timeline: a film reel you can drag through
export function CoverageReel({ items }) {
  const scroller = useRef(null)
  const drag = useRef(null)
  if (!items?.length) return null

  const by = (dir) => scroller.current?.scrollBy({ left: dir * 320, behavior: 'smooth' })
  return (
    <div className="mt-16">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-accent">COVERAGE LOG</p>
          <h4 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] md:text-4xl">{PAGES.media.coverageTitle || 'Every big moment, on film.'}</h4>
        </div>
        <div className="flex gap-2">
          {[-1, 1].map((d) => (
            <button key={d} onClick={() => by(d)} className="grid h-10 w-10 place-items-center rounded-full border border-paper/25 font-mono text-sm hover:border-accent hover:text-accent" aria-label={d < 0 ? 'Back' : 'Forward'}>
              {d < 0 ? '←' : '→'}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={scroller}
        className="film-reel no-scrollbar cursor-grab select-none overflow-x-auto active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') return
          drag.current = { x: e.clientX, left: scroller.current.scrollLeft }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          scroller.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        <div className="flex w-max gap-0 bg-[#0a0705] px-3 py-7">
          {items.map((c, i) => (
            <figure key={i} className="film-frame group relative w-64 shrink-0 px-2 md:w-80">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-black">
                <img src={`${base}${c.image}`} alt={c.title} loading="lazy" draggable="false" className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100" />
                <span className="absolute left-2 top-2 font-mono text-[8px] tracking-[0.2em] text-[#f0b35e]/90">{String(i + 1).padStart(2, '0')}A</span>
              </div>
              <figcaption className="mt-3 px-1">
                <p className="font-mono text-[9px] tracking-[0.3em] text-paper/45">{String(c.date || '').toUpperCase()}</p>
                <p className="mt-1 text-base font-bold leading-tight">{c.title}</p>
                {c.note && <p className="mt-1 text-xs leading-snug text-paper/55">{c.note}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <p className="mt-3 font-mono text-[9px] tracking-[0.3em] text-paper/35">DRAG ↔ TO SCROLL THE REEL</p>
    </div>
  )
}

// ───────────────────────────── the real Facebook page, live (only if a real page link is set)
export function FacebookFeed({ page, name }) {
  const ref = useRef(null)
  const [show, setShow] = useState(false)
  const real = /facebook\.com\/[^/?#]+/i.test(page || '')
  useEffect(() => {
    if (!real) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setShow(true), io.disconnect()), { rootMargin: '400px' })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [real])
  if (!real) return null

  const src = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(page)}&tabs=timeline&width=380&height=620&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`
  return (
    <div ref={ref} className="mt-16 grid items-center gap-10 md:grid-cols-12">
      <div className="md:col-span-5">
        <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-accent">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e5484d]" /> LIVE FROM THE PAGE
        </p>
        <h4 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] md:text-5xl">Latest posts, straight from Facebook.</h4>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/60">This feed updates on its own — whatever goes up on the {name} page shows up here.</p>
        <a href={page} target="_blank" rel="noreferrer" className="glow-hover mt-6 inline-block rounded-full bg-[#1877f2] px-6 py-3 font-mono text-[11px] tracking-[0.2em] text-white" style={{ '--glow': 'rgba(24,119,242,.6)' }}>
          FOLLOW ON FACEBOOK ↗
        </a>
      </div>
      <div className="md:col-span-7">
        <div className="mx-auto w-full max-w-[400px] rounded-[2.2rem] border border-paper/15 bg-black p-2.5 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]">
          <div className="h-[620px] overflow-hidden rounded-[1.7rem] bg-white">
            {show ? (
              <iframe title={`${name} on Facebook`} src={src} width="100%" height="620" style={{ border: 'none', overflow: 'hidden' }} scrolling="no" allow="encrypted-media" loading="lazy" />
            ) : (
              <div className="grid h-full place-items-center font-mono text-[10px] tracking-[0.3em] text-black/40">LOADING…</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { STATUSES, STATUS_CONFIG } from '../constants/statuses'

const SPOT_RE = /^[A-ZА-ЯІЇЄ]\d+(_\d+)?$/

/* ── Status fill / stroke config ─────────────────── */
const SPOT_STYLE = {
  [STATUSES.EMPTY]:  {
    fill:    '#12122a',
    stroke:  '#3a3a6e',
    strokeW: '1',
    dash:    '6 3',
  },
  [STATUSES.BOOKED]: {
    fill:    'rgba(245,158,11,0.18)',
    stroke:  'rgba(245,158,11,0.85)',
    strokeW: '1.5',
    dash:    '',
  },
  [STATUSES.RENTED]: {
    fill:    'rgba(59,130,246,0.18)',
    stroke:  'rgba(59,130,246,0.85)',
    strokeW: '1.5',
    dash:    '',
  },
  [STATUSES.SOLD]: {
    fill:    'rgba(16,185,129,0.18)',
    stroke:  'rgba(16,185,129,0.9)',
    strokeW: '1.5',
    dash:    '',
  },
}

/* ── CSS injected once for hover / selected glows ── */
const SPOT_CSS = `
  path.ps { cursor: pointer; transition: fill 0.2s, opacity 0.15s; }
  path.ps:hover { opacity: 0.75; }

  path.ps.s-booked { filter: drop-shadow(0 0 5px rgba(245,158,11,0.4)); }
  path.ps.s-booked:hover { filter: drop-shadow(0 0 10px rgba(245,158,11,0.7)); }

  path.ps.s-rented { filter: drop-shadow(0 0 5px rgba(59,130,246,0.4)); }
  path.ps.s-rented:hover { filter: drop-shadow(0 0 10px rgba(59,130,246,0.7)); }

  path.ps.s-sold { filter: drop-shadow(0 0 7px rgba(16,185,129,0.5)); }
  path.ps.s-sold:hover { filter: drop-shadow(0 0 14px rgba(16,185,129,0.8)); }

  path.ps.selected {
    stroke-dasharray: none !important;
    stroke-width: 2.5 !important;
    filter: drop-shadow(0 0 10px rgba(255,255,255,0.55)) !important;
  }

  /* Labels: fade in/out based on zoom via data-attr on SVG */
  svg[data-zoom="low"]  #labels { opacity: 0; transition: opacity 0.3s; }
  svg[data-zoom="mid"]  #labels { opacity: 0.5; transition: opacity 0.3s; }
  svg[data-zoom="high"] #labels { opacity: 1; transition: opacity 0.3s; }
`

const SVG_W = 1670
const SVG_H = 1842

export default function MapView({ spots, onSpotClick }) {
  const wrapperRef     = useRef(null)
  const svgRef         = useRef(null)
  const selectedRef    = useRef(null)       // currently highlighted path element
  const onClickRef     = useRef(onSpotClick) // always-fresh callback ref
  const [ready, setReady] = useState(false)

  // Keep ref in sync with latest prop (avoids stale closures in event handlers)
  useEffect(() => { onClickRef.current = onSpotClick }, [onSpotClick])

  // pan / zoom refs
  const sc       = useRef(1)
  const ox       = useRef(0)
  const oy       = useRef(0)
  const pan      = useRef(false)   // true only if mouse moved after mousedown
  const hasMoved = useRef(false)   // distinguishes click from pan
  const st       = useRef({ x: 0, y: 0 })

  /* ── apply current transform to SVG ──────────── */
  function applyT() {
    if (!svgRef.current) return
    svgRef.current.style.transform =
      `translate(calc(-50% + ${ox.current}px), calc(-50% + ${oy.current}px)) scale(${sc.current})`

    // fade labels based on effective zoom
    const s = sc.current
    svgRef.current.dataset.zoom = s < 0.7 ? 'low' : s < 1.4 ? 'mid' : 'high'
  }

  /* ── style a single spot path ────────────────── */
  function styleSpot(path, status) {
    const s = SPOT_STYLE[status] ?? SPOT_STYLE[STATUSES.EMPTY]
    path.setAttribute('fill',             s.fill)
    path.setAttribute('stroke',           s.stroke)
    path.setAttribute('stroke-width',     s.strokeW)
    path.setAttribute('stroke-dasharray', s.dash)
    path.className.baseVal = `ps s-${status}`
  }

  /* ── load & inject SVG ───────────────────────── */
  useEffect(() => {
    if (!document.getElementById('ps-css')) {
      const style = document.createElement('style')
      style.id = 'ps-css'
      style.textContent = SPOT_CSS
      document.head.appendChild(style)
    }

    fetch('/parking_clean.svg')
      .then(r => r.text())
      .then(html => {
        const wrapper = wrapperRef.current
        if (!wrapper) return

        // remove old svg if any
        wrapper.querySelector('svg')?.remove()
        wrapper.insertAdjacentHTML('afterbegin', html)

        const svg = wrapper.querySelector('svg')
        if (!svg) return

        /* ── size SVG to fit container ── */
        const { width: cw, height: ch } = wrapper.getBoundingClientRect()
        const fit = Math.min(cw / SVG_W, ch / SVG_H) * 0.92   // 92% of available space

        svg.removeAttribute('width')
        svg.removeAttribute('height')
        svg.style.width           = SVG_W * fit + 'px'
        svg.style.height          = SVG_H * fit + 'px'
        svg.style.display         = 'block'
        svg.style.position        = 'absolute'
        svg.style.top             = '50%'
        svg.style.left            = '50%'
        svg.style.transform       = 'translate(-50%, -50%) scale(1)'
        svg.style.transformOrigin = '50% 50%'
        svg.style.userSelect      = 'none'

        /* ── style all parking spots ── */
        svg.querySelectorAll('path[id]').forEach(path => {
          const id = (path.getAttribute('id') || '').trim()
          if (!id || !SPOT_RE.test(id)) return
          path.setAttribute('data-spot-id', id)
          styleSpot(path, spots[id]?.status ?? STATUSES.EMPTY)
        })

        // set initial label visibility
        svg.dataset.zoom = 'mid'

        svgRef.current = svg
        setReady(true)
      })
      .catch(console.error)
  }, [])    // mount only

  /* ── re-color when spot data changes ─────────── */
  useEffect(() => {
    if (!ready || !svgRef.current) return
    svgRef.current.querySelectorAll('path[data-spot-id]').forEach(path => {
      const id     = path.getAttribute('data-spot-id')
      const status = spots[id]?.status ?? STATUSES.EMPTY
      styleSpot(path, status)
      if (selectedRef.current === path) path.classList.add('selected')
    })
  }, [ready, spots])

  /* ── click handler — uses ref so effect runs once only ── */
  useEffect(() => {
    if (!ready || !svgRef.current) return
    const svg = svgRef.current

    function onClick(e) {
      // Don't fire if user was actually panning (moved mouse)
      if (pan.current) return

      const path = e.target.closest('path[data-spot-id]')

      // Deselect previous spot
      if (selectedRef.current) {
        selectedRef.current.classList.remove('selected')
        selectedRef.current = null
      }

      if (!path) return
      const id = path.getAttribute('data-spot-id')
      if (!id) return

      e.stopPropagation()

      // Highlight selected spot on map
      path.classList.add('selected')
      selectedRef.current = path

      // Open modal via always-fresh ref
      onClickRef.current(id)
    }

    svg.addEventListener('click', onClick)
    return () => svg.removeEventListener('click', onClick)
  }, [ready])  // ← intentionally only re-runs when SVG loads

  /* ── pan & zoom ──────────────────────────────── */
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const clamp = v => Math.min(Math.max(v, 0.1), 12)

    function onWheel(e) {
      e.preventDefault()
      sc.current = clamp(sc.current * (e.deltaY < 0 ? 1.12 : 0.9))
      applyT()
    }
    function onDown(e) {
      if (e.button !== 0) return
      pan.current      = true
      hasMoved.current = false
      st.current       = { x: e.clientX - ox.current, y: e.clientY - oy.current }
      el.style.cursor  = 'grabbing'
    }
    function onMove(e) {
      if (!pan.current) return
      hasMoved.current = true
      ox.current = e.clientX - st.current.x
      oy.current = e.clientY - st.current.y
      applyT()
    }
    function onUp() {
      pan.current     = hasMoved.current  // stays true only if actually panned
      el.style.cursor = 'grab'
      // reset hasMoved after a tick so click handler can read it
      setTimeout(() => { pan.current = false; hasMoved.current = false }, 0)
    }

    let td = 0
    function onTStart(e) {
      if (e.touches.length === 1) {
        pan.current = true
        st.current = { x: e.touches[0].clientX - ox.current, y: e.touches[0].clientY - oy.current }
      }
      if (e.touches.length === 2) td = tdist(e)
    }
    function onTMove(e) {
      if (e.touches.length === 1 && pan.current) {
        ox.current = e.touches[0].clientX - st.current.x
        oy.current = e.touches[0].clientY - st.current.y
        applyT()
      }
      if (e.touches.length === 2) {
        const d = tdist(e); sc.current = clamp(sc.current * d / td); td = d; applyT()
      }
    }
    function tdist(e) {
      return Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY)
    }

    el.addEventListener('wheel',      onWheel, { passive: false })
    el.addEventListener('mousedown',  onDown)
    el.addEventListener('touchstart', onTStart, { passive: true })
    el.addEventListener('touchmove',  onTMove,  { passive: true })
    el.addEventListener('touchend',   () => { pan.current = false })
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)

    return () => {
      el.removeEventListener('wheel',      onWheel)
      el.removeEventListener('mousedown',  onDown)
      el.removeEventListener('touchstart', onTStart)
      el.removeEventListener('touchmove',  onTMove)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [])

  function zoom(f) { sc.current = Math.min(Math.max(sc.current * f, 0.1), 12); applyT() }
  function reset()  { sc.current = 1; ox.current = 0; oy.current = 0; applyT() }

  /* ── render ──────────────────────────────────── */
  return (
    <div className="relative w-full h-full bg-[#050505] border border-zinc-800/50 rounded-[2.5rem] overflow-hidden">

      {/* dot-grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* zoom controls */}
      <div className="absolute top-5 right-5 z-20 flex flex-col gap-1.5">
        {[
          { l: '+', fn: () => zoom(1.2),  t: 'Збільшити' },
          { l: '−', fn: () => zoom(0.83), t: 'Зменшити'  },
          { l: '⊙', fn: reset,            t: 'Скинути'   },
        ].map(({ l, fn, t }) => (
          <button key={l} onClick={fn} title={t}
            className="w-9 h-9 bg-black/70 backdrop-blur-md border border-zinc-800 rounded-xl
              text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/40
              transition-all font-mono text-base flex items-center justify-center">
            {l}
          </button>
        ))}
      </div>

      {/* legend */}
      <div className="absolute bottom-5 right-5 z-20 bg-black/70 backdrop-blur-md border border-zinc-800 rounded-3xl p-5 space-y-3">
        {Object.values(STATUS_CONFIG).map(cfg => (
          <div key={cfg.label} className="flex items-center gap-3">
            <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
              {cfg.label}
            </span>
          </div>
        ))}
      </div>

      {/* SVG injected here */}
      <div
        ref={wrapperRef}
        className="w-full h-full relative overflow-hidden"
        style={{ cursor: 'grab' }}
      >
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-zinc-700 font-mono text-xs tracking-[0.3em] uppercase animate-pulse">
              Loading map…
            </p>
          </div>
        )}
      </div>

      {/* hint */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md border border-zinc-800/60 rounded-full px-5 py-1.5">
          <p className="text-[10px] text-zinc-700 font-mono tracking-widest uppercase whitespace-nowrap">
            Click spot · Scroll to zoom · Drag to pan
          </p>
        </div>
      </div>
    </div>
  )
}

import React from 'react'

const VIEW_TITLES = {
  dashboard: 'Terminal View',
  map:       'Architectural Map',
}

export default function Header({ view, stats, totalSpots }) {
  const occupancy = totalSpots > 0
    ? Math.round(((stats.booked + stats.rented + stats.sold) / totalSpots) * 100)
    : 0

  return (
    <header className="px-8 md:px-12 py-8 border-b border-zinc-900/60 bg-gradient-to-b from-black to-transparent">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 text-emerald-500 font-mono text-[10px] tracking-[0.4em] uppercase mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live System Status
          </div>
          <h1 className="text-4xl font-bold tracking-tighter uppercase italic text-zinc-100">
            {VIEW_TITLES[view]}
          </h1>
        </div>

        <div className="flex gap-4">
          <StatChip label="Вільних" value={stats.empty.toString().padStart(2, '0')} />
          <StatChip label="Зайнятість" value={`${occupancy}%`} accent />
        </div>
      </div>
    </header>
  )
}

function StatChip({ label, value, accent }) {
  return (
    <div className="bg-zinc-900/80 border border-zinc-800 px-6 py-3 rounded-2xl">
      <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1 font-mono">{label}</p>
      <p className={`text-2xl font-mono font-bold ${accent ? 'text-emerald-500' : 'text-zinc-100'}`}>
        {value}
      </p>
    </div>
  )
}

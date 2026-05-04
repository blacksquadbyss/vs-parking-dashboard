import React from 'react'
import { X } from 'lucide-react'
import {
  UNIT_STATUSES,
  UNIT_STATUS_CONFIG,
  generateUnitMeta,
} from '../constants/locations'

export default function FloorPanel({ buildingId, floor, locationConfig, units, onUnitClick, onClose }) {
  const buildingConfig = locationConfig.buildings[buildingId]
  const unitCount = buildingConfig.floorUnits[floor] ?? 0

  const apartments = Array.from({ length: unitCount }, (_, i) => {
    const meta = generateUnitMeta(buildingId, floor, i)
    const saved = units[meta.id] ?? {}
    return { ...meta, status: UNIT_STATUSES.AVAILABLE, ...saved }
  })

  const counts = Object.values(UNIT_STATUSES).reduce((acc, s) => {
    acc[s] = apartments.filter(a => a.status === s).length
    return acc
  }, {})

  return (
    <div className="w-72 h-full bg-[#090909] border-l border-zinc-800 flex flex-col animate-slide-up shrink-0">

      {/* Header */}
      <div className="px-6 py-5 border-b border-zinc-800/60">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[9px] font-mono text-emerald-500 uppercase tracking-[0.35em] mb-1">
              {buildingConfig.name}
            </p>
            <h2 className="text-3xl font-mono font-bold tracking-tighter italic">
              {floor}<span className="text-zinc-600 text-lg ml-1">пов.</span>
            </h2>
            <p className="text-[9px] text-zinc-600 font-mono uppercase tracking-widest mt-1">
              {unitCount} квартир
            </p>
          </div>
          <button onClick={onClose}
            className="p-2 text-zinc-600 hover:text-white transition-colors rounded-xl hover:bg-zinc-900 mt-1">
            <X size={18} />
          </button>
        </div>

        {/* Status summary bar */}
        <div className="mt-4 flex gap-2 flex-wrap">
          {Object.entries(UNIT_STATUS_CONFIG).map(([status, cfg]) => (
            counts[status] > 0 && (
              <span key={status}
                className={`flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-wider ${cfg.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                {counts[status]} {cfg.label}
              </span>
            )
          ))}
        </div>
      </div>

      {/* Apartment grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-2">
        {apartments.map(apt => {
          const cfg = UNIT_STATUS_CONFIG[apt.status]
          return (
            <button
              key={apt.id}
              onClick={() => onUnitClick(apt.id, apt)}
              className={`relative text-left p-3 rounded-2xl border ${cfg.bg} ${cfg.border}
                hover:scale-[1.03] active:scale-[0.97] transition-all duration-200 overflow-hidden`}
            >
              {/* Room type badge (background) */}
              <span className="absolute top-1 right-2 text-[18px] font-mono font-black opacity-5 select-none">
                {apt.type}
              </span>

              <p className="text-sm font-mono font-bold tracking-tighter">{apt.displayNumber}</p>
              <p className={`text-[9px] uppercase tracking-widest font-bold mt-0.5 ${cfg.text}`}>
                {cfg.label}
              </p>
              <p className="text-[10px] text-zinc-500 mt-1">
                {apt.type} · {apt.area} м²
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

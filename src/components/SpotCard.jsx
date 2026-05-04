import React from 'react'
import { Shield, Key, Clock, Plus, MapPin } from 'lucide-react'
import { STATUSES, STATUS_CONFIG } from '../constants/statuses'

const STATUS_ICON = {
  [STATUSES.SOLD]:   <Shield size={14} />,
  [STATUSES.RENTED]: <Key size={14} />,
  [STATUSES.BOOKED]: <Clock size={14} />,
  [STATUSES.EMPTY]:  <Plus size={14} />,
}

export default function SpotCard({ spotId, data, onClick }) {
  const status = data?.status ?? STATUSES.EMPTY
  const cfg    = STATUS_CONFIG[status]

  return (
    <button
      onClick={onClick}
      className={`group relative h-48 border-2 ${cfg.border} ${cfg.color} ${cfg.glow}
        rounded-3xl p-6 transition-all duration-500 hover:scale-[1.02] active:scale-[0.98]
        flex flex-col justify-between items-start text-left overflow-hidden w-full`}
    >
      {/* Background icon */}
      <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-150 transition-transform duration-700">
        <MapPin size={80} />
      </div>

      {/* Top row */}
      <div className="flex justify-between w-full items-start">
        <span className="text-2xl font-mono font-bold tracking-tighter">{spotId}</span>
        <div className={`p-2 rounded-full border ${cfg.border} ${cfg.text}`}>
          {STATUS_ICON[status]}
        </div>
      </div>

      {/* Bottom info */}
      <div>
        <p className={`text-[10px] uppercase tracking-widest font-bold mb-1 ${cfg.text}`}>
          {cfg.label}
        </p>
        <p className="text-sm font-medium truncate w-full text-zinc-200">
          {status === STATUSES.EMPTY ? '—' : (data?.tenant || data?.name || '—')}
        </p>
        {data?.end && (
          <p className="text-[10px] text-zinc-600 mt-1 font-mono">
            до {data.end}
          </p>
        )}
      </div>
    </button>
  )
}

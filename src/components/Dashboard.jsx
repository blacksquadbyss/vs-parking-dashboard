import React from 'react'
import SpotCard from './SpotCard'
import { STATUSES } from '../constants/statuses'

export default function Dashboard({ spotIds, spots, onSpotClick }) {
  if (!spotIds.length) {
    return (
      <div className="flex items-center justify-center h-64 text-zinc-700 font-mono text-sm tracking-widest">
        Завантаження даних...
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-4 animate-slide-up">
      {spotIds.map(id => (
        <SpotCard
          key={id}
          spotId={id}
          data={spots[id]}
          onClick={() => onSpotClick(id)}
        />
      ))}
    </div>
  )
}

export const UNIT_STATUSES = {
  AVAILABLE: 'available',
  RESERVED:  'reserved',
  SOLD:      'sold',
  RENTED:    'rented',
}

export const UNIT_STATUS_CONFIG = {
  available: {
    label:  'Вільна',
    bg:     'bg-zinc-800',
    border: 'border-zinc-700',
    text:   'text-zinc-400',
    dot:    'bg-zinc-500',
    hex:    '#52525b',
    frontColor: '#1a2535',
    sideColor:  '#12192a',
    topColor:   '#1e2e40',
  },
  reserved: {
    label:  'Резерв',
    bg:     'bg-amber-500/10',
    border: 'border-amber-500/40',
    text:   'text-amber-400',
    dot:    'bg-amber-500',
    hex:    '#f59e0b',
    frontColor: '#2d1f00',
    sideColor:  '#221700',
    topColor:   '#3a2800',
  },
  sold: {
    label:  'Продано',
    bg:     'bg-emerald-500/10',
    border: 'border-emerald-500/40',
    text:   'text-emerald-400',
    dot:    'bg-emerald-500',
    hex:    '#10b981',
    frontColor: '#0a2e1f',
    sideColor:  '#072216',
    topColor:   '#0d3a28',
  },
  rented: {
    label:  'Оренда',
    bg:     'bg-blue-500/10',
    border: 'border-blue-500/40',
    text:   'text-blue-400',
    dot:    'bg-blue-500',
    hex:    '#3b82f6',
    frontColor: '#0f1f3a',
    sideColor:  '#0a172e',
    topColor:   '#122648',
  },
}

// Unit type definitions
export const UNIT_TYPE_ROTATION = ['1BR', '2BR', '2BR', '3BR', '2BR', '1BR', '2BR', '3BR']
export const UNIT_BASE_AREAS    = { '1BR': 42, '2BR': 62, '3BR': 88 }

export function generateUnitMeta(buildingId, floor, unitIndex) {
  const type = UNIT_TYPE_ROTATION[unitIndex % UNIT_TYPE_ROTATION.length]
  const area = UNIT_BASE_AREAS[type] + (unitIndex % 3) * 8
  return {
    id:            `${buildingId}_f${floor}_u${unitIndex + 1}`,
    displayNumber: `${floor}${String(unitIndex + 1).padStart(2, '0')}`,
    type,
    area,
  }
}

export const LOCATIONS = {
  park_avenue: {
    id:   'park_avenue',
    name: 'Park Avenue',
    buildings: {
      bud_A: {
        id:   'bud_A',
        name: 'Будинок A',
        floors: 16,
        // Floors 1–2 have no apartments (commercial/lobby)
        floorUnits: {
           3:  8,  4:  9,  5: 11,  6: 12,  7: 13,  8: 14,
           9: 14, 10: 13, 11: 12, 12: 11, 13: 10, 14:  9,
          15:  7, 16:  4,
        },
      },
      bud_B: {
        id:   'bud_B',
        name: 'Будинок B',
        floors: 16,
        floorUnits: {
           3:  9,  4: 10,  5: 12,  6: 13,  7: 14,  8: 15,
           9: 15, 10: 14, 11: 13, 12: 12, 13: 10, 14:  9,
          15:  7, 16:  5,
        },
      },
    },
    parking: {
      enabled: true,
      svgPath: '/parking_clean.svg',
    },
  },
}

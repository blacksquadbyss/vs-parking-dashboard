export const STATUSES = {
  EMPTY:  'empty',
  BOOKED: 'booked',
  RENTED: 'rented',
  SOLD:   'sold',
}

export const STATUS_CONFIG = {
  [STATUSES.EMPTY]: {
    label:  'Вільне',
    color:  'bg-zinc-800',
    border: 'border-zinc-700',
    text:   'text-zinc-400',
    hex:    '#52525b',
    fill:   'rgba(82,82,91,0.15)',
    stroke: 'rgba(82,82,91,0.5)',
    glow:   'shadow-[0_0_20px_rgba(39,39,42,0.4)]',
    dot:    'bg-zinc-600',
  },
  [STATUSES.BOOKED]: {
    label:  'Заброньовано',
    color:  'bg-amber-500/10',
    border: 'border-amber-500/50',
    text:   'text-amber-400',
    hex:    '#f59e0b',
    fill:   'rgba(245,158,11,0.18)',
    stroke: 'rgba(245,158,11,0.7)',
    glow:   'shadow-[0_0_20px_rgba(245,158,11,0.15)]',
    dot:    'bg-amber-500',
  },
  [STATUSES.RENTED]: {
    label:  'Орендовано',
    color:  'bg-blue-500/10',
    border: 'border-blue-500/50',
    text:   'text-blue-400',
    hex:    '#3b82f6',
    fill:   'rgba(59,130,246,0.18)',
    stroke: 'rgba(59,130,246,0.7)',
    glow:   'shadow-[0_0_20px_rgba(59,130,246,0.15)]',
    dot:    'bg-blue-500',
  },
  [STATUSES.SOLD]: {
    label:  'Продано',
    color:  'bg-emerald-500/10',
    border: 'border-emerald-500/50',
    text:   'text-emerald-400',
    hex:    '#10b981',
    fill:   'rgba(16,185,129,0.18)',
    stroke: 'rgba(16,185,129,0.7)',
    glow:   'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
    dot:    'bg-emerald-500',
  },
}

// IDs of non-parking SVG elements to skip
export const SVG_SKIP_PATTERN = /mask|frame|vector|знімок|pattern|image|group/i

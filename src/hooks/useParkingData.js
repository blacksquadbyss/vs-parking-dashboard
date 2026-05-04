import { useState, useCallback } from 'react'
import { STATUSES } from '../constants/statuses'

const STORAGE_KEY = 'vs_parking_data_v2'

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (_) {}
}

/**
 * Returns spot data map + helpers.
 * data shape: { [spotId]: { status, name, tenant, phone, start, end, price, notes } }
 */
export function useParkingData() {
  const [spots, setSpots] = useState(() => loadFromStorage())

  const getSpot = useCallback((id) => {
    return spots[id] ?? { status: STATUSES.EMPTY }
  }, [spots])

  const saveSpot = useCallback((id, updates) => {
    setSpots(prev => {
      const next = {
        ...prev,
        [id]: { ...(prev[id] ?? { status: STATUSES.EMPTY }), ...updates },
      }
      saveToStorage(next)
      return next
    })
  }, [])

  const stats = useCallback((totalSpots) => {
    const counts = { empty: 0, booked: 0, rented: 0, sold: 0 }
    Object.values(spots).forEach(s => {
      if (s.status && counts[s.status] !== undefined) counts[s.status]++
    })
    counts.empty = Math.max(0, totalSpots - counts.booked - counts.rented - counts.sold)
    return counts
  }, [spots])

  return { spots, getSpot, saveSpot, stats }
}

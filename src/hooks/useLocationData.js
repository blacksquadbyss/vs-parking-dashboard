import { useState, useCallback } from 'react'
import { UNIT_STATUSES } from '../constants/locations'

const STORAGE_KEY = 'vs_location_data_v1'

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} }
}
function save(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

export function useLocationData() {
  const [units, setUnits] = useState(load)

  const getUnit = useCallback((id) => {
    return units[id] ?? { status: UNIT_STATUSES.AVAILABLE }
  }, [units])

  const saveUnit = useCallback((id, data) => {
    setUnits(prev => {
      const next = { ...prev, [id]: { ...(prev[id] ?? {}), ...data } }
      save(next)
      return next
    })
  }, [])

  // Returns { available, reserved, sold, rented } counts for a building floor
  const floorStats = useCallback((buildingId, floor, unitCount) => {
    const counts = { available: 0, reserved: 0, sold: 0, rented: 0 }
    for (let i = 1; i <= unitCount; i++) {
      const key = `${buildingId}_f${floor}_u${i}`
      const status = units[key]?.status ?? UNIT_STATUSES.AVAILABLE
      counts[status] = (counts[status] || 0) + 1
    }
    return counts
  }, [units])

  return { units, getUnit, saveUnit, floorStats }
}

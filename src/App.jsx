import React, { useState, useEffect, useCallback } from 'react'
import Login        from './components/Login'
import Nav          from './components/Nav'
import Header       from './components/Header'
import Dashboard    from './components/Dashboard'
import MapView      from './components/MapView'
import SpotModal    from './components/SpotModal'
import LocationView from './components/LocationView'
import UnitModal    from './components/UnitModal'
import { useParkingData }  from './hooks/useParkingData'
import { useLocationData } from './hooks/useLocationData'
import { generateUnitMeta } from './constants/locations'

const SPOT_RE = /^[A-ZА-ЯІЇЄa-z]\d+(_\d+)?$/

export default function App() {
  const [authed, setAuthed]         = useState(false)
  const [view, setView]             = useState('dashboard')
  const [selectedId, setSelectedId] = useState(null)
  const [spotIds, setSpotIds]       = useState([])

  // Parking data (existing)
  const { spots, getSpot, saveSpot, stats } = useParkingData()

  // Location/apartment data (new)
  const { units, getUnit, saveUnit, floorStats } = useLocationData()
  const [selectedUnit, setSelectedUnit] = useState(null) // { id, meta }

  useEffect(() => {
    fetch('/parking_clean.svg')
      .then(r => r.text())
      .then(text => {
        const parser = new DOMParser()
        const doc    = parser.parseFromString(text, 'image/svg+xml')
        const ids    = []
        doc.querySelectorAll('path[id]').forEach(path => {
          const id = (path.getAttribute('id') || '').trim()
          if (!id || !SPOT_RE.test(id)) return
          ids.push(id)
        })
        ids.sort((a, b) => {
          const letter = (s) => s.match(/^[A-Z]/)?.[0] || s[0]
          const num    = (s) => parseInt(s.match(/\d+/)?.[0] || '0')
          const la = letter(a), lb = letter(b)
          return la !== lb ? la.localeCompare(lb) : num(a) - num(b)
        })
        setSpotIds(ids)
      })
      .catch(console.error)
  }, [])

  const handleSpotClick  = useCallback((id) => setSelectedId(id), [])
  const handleSaveSpot   = useCallback((id, data) => { saveSpot(id, data); setSelectedId(null) }, [saveSpot])

  const handleUnitClick  = useCallback((id, meta) => setSelectedUnit({ id, meta }), [])
  const handleSaveUnit   = useCallback((id, data) => { saveUnit(id, data); setSelectedUnit(null) }, [saveUnit])

  if (!authed) return <Login onSuccess={() => setAuthed(true)} />

  const currentStats = stats(spotIds.length)

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 overflow-hidden selection:bg-emerald-500 selection:text-black">
      <div className="fixed inset-0 opacity-[0.06] pointer-events-none dot-grid" />

      <Nav view={view} setView={setView} onLogout={() => setAuthed(false)} />

      <div className="pl-20 h-screen flex flex-col">
        <Header view={view} stats={currentStats} totalSpots={spotIds.length} />

        <main className="flex-1 min-h-0 px-8 md:px-12 py-8 flex flex-col">
          {view === 'dashboard' && (
            <div className="flex-1 min-h-0 overflow-y-auto px-1 py-2">
              <Dashboard spotIds={spotIds} spots={spots} onSpotClick={handleSpotClick} />
            </div>
          )}
          {view === 'map' && (
            <div className="flex-1 min-h-0">
              <MapView spots={spots} onSpotClick={handleSpotClick} />
            </div>
          )}
          {view === 'location' && (
            <div className="flex-1 min-h-0">
              <LocationView
                units={units}
                floorStats={floorStats}
                onUnitClick={handleUnitClick}
                spots={spots}
                onSpotClick={handleSpotClick}
              />
            </div>
          )}
        </main>
      </div>

      {/* Parking spot modal */}
      {selectedId && (
        <SpotModal
          spotId={selectedId}
          data={spots[selectedId]}
          onClose={() => setSelectedId(null)}
          onSave={handleSaveSpot}
        />
      )}

      {/* Apartment unit modal */}
      {selectedUnit && (
        <UnitModal
          unitId={selectedUnit.id}
          unitMeta={selectedUnit.meta}
          data={getUnit(selectedUnit.id)}
          onClose={() => setSelectedUnit(null)}
          onSave={handleSaveUnit}
        />
      )}
    </div>
  )
}

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Html, Grid } from '@react-three/drei'
import * as THREE from 'three'
import { LOCATIONS } from '../constants/locations'
import MapView from './MapView'
import FloorPanel from './FloorPanel'

// ─────────────────────────────────────────────────────────────
//  GEOMETRY CONSTANTS
// ─────────────────────────────────────────────────────────────
const MAIN_W  = 8.0   // building width
const MAIN_D  = 6.0   // building depth (doubled)
const NOTCH_W = 3.0   // notch cut from front-left
const NOTCH_D = 2.4
const EXT_W   = MAIN_W - NOTCH_W   // 5.0
const EXT_D   = MAIN_D - NOTCH_D   // 3.6

// Two buildings on same line, gap between them
// Notches face INWARD (toward each other): bud_A notch at front-right, bud_B notch at front-left
const BX_A      = 0.5
const BX_B      = BX_A + MAIN_W + 2.5   // 11.0
const BZ        = 4.0
const PROTRUDE  = 1.8   // how far commercial base sticks out in front
const COMMERCIAL_FLOORS = 2

const BUILDING_DEFS = {
  bud_A: { bx: BX_A, bz: BZ },
  bud_B: { bx: BX_B, bz: BZ },
}

// Both buildings identical — notch at front-left
function getLShapeParts(bx) {
  return [
    // Back full-width box
    { w: MAIN_W, d: EXT_D,   cx: bx + MAIN_W / 2,            cz: BZ + NOTCH_D + EXT_D / 2 },
    // Front-right box (notch missing at front-left)
    { w: EXT_W,  d: NOTCH_D, cx: bx + NOTCH_W + EXT_W / 2,   cz: BZ + NOTCH_D / 2          },
  ]
}

// ─────────────────────────────────────────────────────────────
//  COLORS
// ─────────────────────────────────────────────────────────────
const BASE   = { body: '#1c2025', side: '#171a1e', top: '#222830', bot: '#0a0b0e' }
const GROUND = { body: '#12141a', side: '#0f1116', top: '#181c22', bot: '#07080c' }
const SEL    = { body: '#1a5848', side: '#124038', top: '#206050', bot: '#060e0c' }
const HOV    = { body: '#1e3a54', side: '#152840', top: '#243e5c', bot: '#070c12' }

function floorPalette(floorNum, isSel, isHov, stats, unitCount) {
  if (isSel) return SEL
  if (isHov) return HOV
  if (unitCount > 0) {
    const occ = (stats.sold + stats.reserved + stats.rented) / unitCount
    if (occ >= 1)   return { body: '#1e2a10', side: '#161e0c', top: '#24321a', bot: '#080e06' }
    if (occ >= 0.5) return { body: '#1a2a1e', side: '#121e16', top: '#202e24', bot: '#060c08' }
  }
  return BASE
}

// ─────────────────────────────────────────────────────────────
//  GLASS BALCONIES
// ─────────────────────────────────────────────────────────────
function BalconyStrip({ w, d, faceSign, isSel }) {
  const BDEPTH = 0.42
  const SLAB_H = 0.07
  const RAIL_H = 0.60
  const BAY_W  = 1.2
  const count  = Math.max(1, Math.round(w / BAY_W))
  const step   = w / count
  const bw     = step * 0.82
  const faceZ  = faceSign * (d / 2)
  const glass  = isSel ? '#6ac8b8' : '#c8dce8'

  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const x     = -w / 2 + (i + 0.5) * step
        const slabZ = faceZ + faceSign * BDEPTH / 2
        const outZ  = faceZ + faceSign * BDEPTH
        return (
          <group key={i}>
            <mesh position={[x, -0.5 + SLAB_H / 2, slabZ]}>
              <boxGeometry args={[bw, SLAB_H, BDEPTH]} />
              <meshStandardMaterial color="#242830" roughness={0.9} />
            </mesh>
            <mesh position={[x, -0.5 + SLAB_H + RAIL_H / 2, outZ]} renderOrder={2}>
              <planeGeometry args={[bw, RAIL_H]} />
              <meshStandardMaterial color={glass} transparent opacity={0.28}
                roughness={0.04} metalness={0.22} depthWrite={false}
                side={THREE.DoubleSide}
                emissive={isSel ? '#1a5040' : '#080e18'} emissiveIntensity={isSel ? 0.15 : 0.06} />
            </mesh>
            <mesh position={[x - bw / 2, -0.5 + SLAB_H + RAIL_H / 2, faceZ + faceSign * BDEPTH / 2]}
              rotation={[0, Math.PI / 2, 0]} renderOrder={2}>
              <planeGeometry args={[BDEPTH, RAIL_H]} />
              <meshStandardMaterial color={glass} transparent opacity={0.22}
                roughness={0.04} metalness={0.22} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[x + bw / 2, -0.5 + SLAB_H + RAIL_H / 2, faceZ + faceSign * BDEPTH / 2]}
              rotation={[0, Math.PI / 2, 0]} renderOrder={2}>
              <planeGeometry args={[BDEPTH, RAIL_H]} />
              <meshStandardMaterial color={glass} transparent opacity={0.22}
                roughness={0.04} metalness={0.22} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            {/* Aluminum rail cap */}
            <mesh position={[x, -0.5 + SLAB_H + RAIL_H + 0.025, outZ]}>
              <boxGeometry args={[bw + 0.04, 0.05, 0.04]} />
              <meshStandardMaterial color="#b0aeaa" metalness={0.75} roughness={0.22} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

// ─────────────────────────────────────────────────────────────
//  VERTICAL ALUMINUM PILASTERS
// ─────────────────────────────────────────────────────────────
function FacadePilasters({ w, d, cx, cz, yBottom, yTop }) {
  const colH   = yTop - yBottom
  const colCY  = yBottom + colH / 2
  const colsZ  = Math.round(w / 0.85) + 1
  const colsX  = Math.round(d / 0.85) + 1
  const color  = '#9a9890'

  return (
    <group position={[cx, colCY, cz]}>
      {[1, -1].map(sign =>
        Array.from({ length: colsZ }, (_, i) => {
          const x = -w / 2 + i * (w / (colsZ - 1))
          return (
            <mesh key={`z${sign}${i}`} position={[x, 0, sign * (d / 2 + 0.04)]}>
              <boxGeometry args={[0.07, colH, 0.08]} />
              <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} />
            </mesh>
          )
        })
      )}
      {[1, -1].map(sign =>
        Array.from({ length: colsX }, (_, i) => {
          const z = -d / 2 + i * (d / (colsX - 1))
          return (
            <mesh key={`x${sign}${i}`} position={[sign * (w / 2 + 0.04), 0, z]}>
              <boxGeometry args={[0.08, colH, 0.07]} />
              <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} />
            </mesh>
          )
        })
      )}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  CORNICE BAND
// ─────────────────────────────────────────────────────────────
function CorniceRing({ w, d, cx, cz, y, thick = 0.07, ext = 0.07 }) {
  const bw = w + ext * 2, bd = d + ext * 2
  const mat = <meshStandardMaterial color="#8a8880" metalness={0.5} roughness={0.3} />
  return (
    <group position={[cx, y, cz]}>
      <mesh position={[0, 0,  bd / 2 - thick / 2]}><boxGeometry args={[bw, thick, thick]} />{mat}</mesh>
      <mesh position={[0, 0, -bd / 2 + thick / 2]}><boxGeometry args={[bw, thick, thick]} />{mat}</mesh>
      <mesh position={[ bw / 2 - thick / 2, 0, 0]}><boxGeometry args={[thick, thick, bd]} />{mat}</mesh>
      <mesh position={[-bw / 2 + thick / 2, 0, 0]}><boxGeometry args={[thick, thick, bd]} />{mat}</mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  ROAD + SIDEWALK
// ─────────────────────────────────────────────────────────────
function Road() {
  const totalW   = (BX_B + MAIN_W) - BX_A
  const cx       = BX_A + totalW / 2
  const roadW     = totalW + 24
  const roadZ     = BZ - 8.5   // road further from building
  const sidewalkZ = BZ - 2.2   // sidewalk between road and buildings

  // Dashed center line
  const dashCount = Math.floor(roadW / 3)

  return (
    <group>
      {/* Asphalt — pastel blue-gray */}
      <mesh position={[cx, 0.01, roadZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roadW, 8]} />
        <meshStandardMaterial color="#8e9aaa" roughness={0.97} metalness={0} />
      </mesh>

      {/* Center divider — pastel amber */}
      <mesh position={[cx, 0.016, roadZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roadW, 0.12]} />
        <meshStandardMaterial color="#d4c484" roughness={0.9} />
      </mesh>

      {/* Lane 1 dashes */}
      {Array.from({ length: dashCount }, (_, i) => (
        <mesh key={`l${i}`}
          position={[cx - roadW / 2 + i * 3 + 1.5, 0.016, roadZ - 2]}
          rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.8, 0.09]} />
          <meshStandardMaterial color="#ddd8c4" roughness={0.9} />
        </mesh>
      ))}

      {/* Lane 2 dashes */}
      {Array.from({ length: dashCount }, (_, i) => (
        <mesh key={`r${i}`}
          position={[cx - roadW / 2 + i * 3 + 1.5, 0.016, roadZ + 2]}
          rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.8, 0.09]} />
          <meshStandardMaterial color="#ddd8c4" roughness={0.9} />
        </mesh>
      ))}

      {/* Edge lines — pastel cream */}
      {[-1, 1].map(sign => (
        <mesh key={sign} position={[cx, 0.016, roadZ + sign * 3.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[roadW, 0.10]} />
          <meshStandardMaterial color="#e0dcd0" roughness={0.9} />
        </mesh>
      ))}

      {/* Sidewalk — pastel warm beige */}
      <mesh position={[cx, 0.015, sidewalkZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[roadW, 3.2]} />
        <meshStandardMaterial color="#c8c2b4" roughness={0.92} />
      </mesh>

      {/* Curb — pastel mid-gray */}
      <mesh position={[cx, 0.025, BZ - 0.65]}>
        <boxGeometry args={[roadW, 0.05, 0.12]} />
        <meshStandardMaterial color="#b4b0a8" roughness={0.85} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  SHARED COMMERCIAL BASE (floors 1-2, spans both buildings)
// ─────────────────────────────────────────────────────────────
function CommercialBase() {
  const totalW = (BX_B + MAIN_W) - BX_A
  const cx     = BX_A + totalW / 2
  const comD   = MAIN_D + PROTRUDE
  const cz     = BZ + (MAIN_D - PROTRUDE) / 2

  return (
    <group>
      {/* Floor 1 */}
      <group position={[cx, 0.5, cz]}>
        <mesh>
          <boxGeometry args={[totalW, 1, comD]} />
          <meshStandardMaterial attach="material-0" color={GROUND.side} roughness={0.85} />
          <meshStandardMaterial attach="material-1" color={GROUND.side} roughness={0.85} />
          <meshStandardMaterial attach="material-2" color={GROUND.top}  roughness={0.9}  />
          <meshStandardMaterial attach="material-3" color={GROUND.bot}  roughness={0.9}  />
          <meshStandardMaterial attach="material-4" color={GROUND.body} roughness={0.8}  />
          <meshStandardMaterial attach="material-5" color={GROUND.body} roughness={0.8}  />
        </mesh>
        {/* Black glass front */}
        <mesh position={[0, 0.04, comD / 2 + 0.006]} renderOrder={1}>
          <planeGeometry args={[totalW * 0.88, 0.75]} />
          <meshStandardMaterial color="#1a2028" transparent opacity={0.82}
            roughness={0.04} metalness={0.3} depthWrite={false} />
        </mesh>
        {/* Black glass back */}
        <mesh position={[0, 0.04, -(comD / 2 + 0.006)]} rotation={[0, Math.PI, 0]} renderOrder={1}>
          <planeGeometry args={[totalW * 0.88, 0.75]} />
          <meshStandardMaterial color="#1a2028" transparent opacity={0.75}
            roughness={0.04} metalness={0.3} depthWrite={false} />
        </mesh>
      </group>

      {/* Floor 2 */}
      <group position={[cx, 1.5, cz]}>
        <mesh>
          <boxGeometry args={[totalW, 1, comD]} />
          <meshStandardMaterial attach="material-0" color={GROUND.side} roughness={0.85} />
          <meshStandardMaterial attach="material-1" color={GROUND.side} roughness={0.85} />
          <meshStandardMaterial attach="material-2" color={GROUND.top}  roughness={0.9}  />
          <meshStandardMaterial attach="material-3" color={GROUND.bot}  roughness={0.9}  />
          <meshStandardMaterial attach="material-4" color={GROUND.body} roughness={0.8}  />
          <meshStandardMaterial attach="material-5" color={GROUND.body} roughness={0.8}  />
        </mesh>
        {/* Black glass floor 2 */}
        <mesh position={[0, 0, comD / 2 + 0.006]} renderOrder={1}>
          <planeGeometry args={[totalW * 0.88, 0.72]} />
          <meshStandardMaterial color="#1a2028" transparent opacity={0.78}
            roughness={0.04} metalness={0.3} depthWrite={false} />
        </mesh>
      </group>

      {/* Cornice / podium top at y=2 */}
      <CorniceRing w={totalW} d={comD} cx={cx} cz={cz} y={2.0} thick={0.10} ext={0.12} />

      {/* Pilasters spanning full commercial width */}
      <FacadePilasters w={totalW} d={comD} cx={cx} cz={cz} yBottom={0} yTop={2} />

      {/* Base plinth */}
      <mesh position={[cx, -0.05, cz]}>
        <boxGeometry args={[totalW + 0.16, 0.10, comD + 0.16]} />
        <meshStandardMaterial color="#0a0c10" roughness={1} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  RESIDENTIAL FLOOR SECTION (floor 3+)
// ─────────────────────────────────────────────────────────────
function FloorSection({ w, d, cx, cz, floorNum, palette, isSel, onClick, onPointerOver, onPointerOut }) {
  const cy = floorNum - 0.5
  return (
    <group position={[cx, cy, cz]}>
      <mesh onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
        <boxGeometry args={[w, 1, d]} />
        <meshStandardMaterial attach="material-0" color={palette.side} roughness={0.85} metalness={0.05} />
        <meshStandardMaterial attach="material-1" color={palette.side} roughness={0.85} metalness={0.05} />
        <meshStandardMaterial attach="material-2" color={palette.top}  roughness={0.9}  metalness={0.02} />
        <meshStandardMaterial attach="material-3" color={palette.bot}  roughness={0.9}  metalness={0.0}  />
        <meshStandardMaterial attach="material-4" color={palette.body} roughness={0.8}  metalness={0.05} />
        <meshStandardMaterial attach="material-5" color={palette.body} roughness={0.8}  metalness={0.05} />
      </mesh>

      {/* Balconies on front and back */}
      <BalconyStrip w={w} d={d} faceSign={ 1} isSel={isSel} />
      <BalconyStrip w={w} d={d} faceSign={-1} isSel={isSel} />

      {isSel && (
        <lineSegments renderOrder={3}>
          <edgesGeometry args={[new THREE.BoxGeometry(w + 0.08, 1.08, d + 0.08)]} />
          <lineBasicMaterial color="#10b981" linewidth={2} />
        </lineSegments>
      )}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  FLOOR GROUP (L-shape = 2 parts)
// ─────────────────────────────────────────────────────────────
function FloorGroup({ defKey, def, floorNum, config, floorStats, selected, onFloorClick, hovered, setHovered }) {
  const parts     = getLShapeParts(def.bx)
  const unitCount = config.floorUnits?.[floorNum] ?? 0
  const stats     = floorStats(defKey, floorNum, unitCount)
  const isSel     = selected === floorNum
  const isHov     = hovered  === floorNum
  const palette   = floorPalette(floorNum, isSel, isHov, stats, unitCount)

  const onClick   = (e) => { e.stopPropagation(); onFloorClick(floorNum) }
  const onPtrOver = (e) => { e.stopPropagation(); setHovered(floorNum) }
  const onPtrOut  = () => setHovered(null)

  return (
    <>
      {parts.map((p, i) => (
        <FloorSection
          key={i}
          w={p.w} d={p.d} cx={p.cx} cz={p.cz}
          floorNum={floorNum} palette={palette} isSel={isSel}
          onClick={onClick} onPointerOver={onPtrOver} onPointerOut={onPtrOut}
        />
      ))}
    </>
  )
}

// ─────────────────────────────────────────────────────────────
//  BUILDING 3D — only residential floors (3+)
// ─────────────────────────────────────────────────────────────
function Building3D({ defKey, def, config, floorStats, selected, onFloorClick, hovered, setHovered }) {
  const { floors, name } = config
  const parts = getLShapeParts(def.bx)
  const cx    = def.bx + MAIN_W / 2
  const cz    = BZ + MAIN_D / 2

  return (
    <group>
      {/* Residential floors only (3 to floors) */}
      {Array.from({ length: floors - COMMERCIAL_FLOORS }, (_, i) => {
        const floorNum = i + COMMERCIAL_FLOORS + 1
        return (
          <FloorGroup
            key={floorNum}
            defKey={defKey} def={def}
            floorNum={floorNum} config={config}
            floorStats={floorStats}
            selected={selected} onFloorClick={onFloorClick}
            hovered={hovered} setHovered={setHovered}
          />
        )
      })}

      {/* Pilasters only on residential height */}
      {parts.map((p, i) => (
        <FacadePilasters
          key={i}
          w={p.w} d={p.d} cx={p.cx} cz={p.cz}
          yBottom={COMMERCIAL_FLOORS}
          yTop={floors}
        />
      ))}

      {/* Top cornice */}
      {parts.map((p, i) => (
        <CorniceRing key={i} w={p.w} d={p.d} cx={p.cx} cz={p.cz} y={floors + 0.05} />
      ))}

      {/* Building label */}
      <Html position={[cx, floors + 1.4, cz]} center distanceFactor={20} style={{ pointerEvents: 'none' }}>
        <div style={{
          color: '#10b981', fontFamily: 'monospace', fontSize: '13px',
          fontWeight: 'bold', letterSpacing: '0.14em',
          textShadow: '0 0 12px rgba(16,185,129,0.5)',
          whiteSpace: 'nowrap', userSelect: 'none', textTransform: 'uppercase',
        }}>
          {name}
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  TREE
// ─────────────────────────────────────────────────────────────
function Tree({ x, z, h = 2.2, r = 0.75, col = '#2a4e1e' }) {
  const trunkH = h * 0.45
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, trunkH / 2, 0]}>
        <cylinderGeometry args={[0.055, 0.09, trunkH, 5]} />
        <meshStandardMaterial color="#3a2414" roughness={1} />
      </mesh>
      <mesh position={[0, trunkH + r * 0.55, 0]}>
        <sphereGeometry args={[r, 8, 6]} />
        <meshStandardMaterial color={col} roughness={0.95} metalness={0} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  BENCH
// ─────────────────────────────────────────────────────────────
function Bench({ x, z, rot = 0 }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {/* Seat — pastel warm wood */}
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[0.9, 0.06, 0.36]} />
        <meshStandardMaterial color="#c8a882" roughness={0.85} />
      </mesh>
      {/* Legs — pastel darker tan */}
      {[-0.3, 0.3].map((ox, i) => (
        <mesh key={i} position={[ox, 0.18, 0]}>
          <boxGeometry args={[0.06, 0.36, 0.34]} />
          <meshStandardMaterial color="#b09878" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  LIGHT POLE
// ─────────────────────────────────────────────────────────────
function LightPole({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      {/* Pole — pastel steel blue */}
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 3.6, 5]} />
        <meshStandardMaterial color="#a8b8c4" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Arm */}
      <mesh position={[0.3, 3.55, 0]} rotation={[0, 0, -Math.PI / 12]}>
        <cylinderGeometry args={[0.025, 0.025, 0.65, 4]} />
        <meshStandardMaterial color="#a8b8c4" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Light head — pastel warm white */}
      <mesh position={[0.6, 3.55, 0]}>
        <boxGeometry args={[0.22, 0.08, 0.12]} />
        <meshStandardMaterial color="#e8eef4" emissive="#c8d8e8" emissiveIntensity={0.5}
          metalness={0.2} roughness={0.3} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  SURROUNDINGS — plaza, trees, benches, lights
// ─────────────────────────────────────────────────────────────
function Surroundings() {
  const totalW  = (BX_B + MAIN_W) - BX_A   // 18.5
  const cx      = BX_A + totalW / 2         // 9.75
  const gapCX   = (BX_A + MAIN_W + BX_B) / 2  // center of gap between towers
  const gapW    = BX_B - (BX_A + MAIN_W)      // 2.5
  const comFront = BZ - PROTRUDE               // front edge of commercial

  return (
    <group>
      {/* ── Entry plaza — pastel stone ── */}
      <mesh position={[cx, 0.012, comFront - 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[totalW + 4, PROTRUDE + 1.6 + 1.6]} />
        <meshStandardMaterial color="#ccc6b8" roughness={0.9} />
      </mesh>

      {/* Plaza accent stripes — lighter tone */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = BX_A - 0.5 + (i / 6) * (totalW + 1)
        return (
          <mesh key={i} position={[x, 0.014, comFront - 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.06, PROTRUDE + 1.6 + 1.6]} />
            <meshStandardMaterial color="#dcd8cc" roughness={0.85} />
          </mesh>
        )
      })}

      {/* ── Courtyard — pastel lavender-gray ── */}
      <mesh position={[gapCX, 0.012, BZ + MAIN_D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[gapW, MAIN_D]} />
        <meshStandardMaterial color="#bab6c8" roughness={0.88} />
      </mesh>
      {/* Circular accent — slightly darker */}
      <mesh position={[gapCX, 0.016, BZ + MAIN_D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 20]} />
        <meshStandardMaterial color="#a8a4b8" roughness={0.82} />
      </mesh>

      {/* ── Trees — left flank ── */}
      <Tree x={-1.6} z={BZ + 0.8} h={2.8} r={0.9} />
      <Tree x={-2.8} z={BZ + 2.5} h={3.4} r={1.1} col="#1e4016" />
      <Tree x={-1.8} z={BZ + 4.5} h={2.6} r={0.85} />
      <Tree x={-3.0} z={BZ + 6.2} h={3.0} r={1.0} col="#243a18" />
      <Tree x={-1.4} z={BZ + 7.5} h={2.2} r={0.75} />

      {/* ── Trees — right flank ── */}
      <Tree x={BX_B + MAIN_W + 1.6} z={BZ + 0.8} h={2.8} r={0.9} />
      <Tree x={BX_B + MAIN_W + 2.8} z={BZ + 2.5} h={3.4} r={1.1} col="#1e4016" />
      <Tree x={BX_B + MAIN_W + 1.8} z={BZ + 4.5} h={2.6} r={0.85} />
      <Tree x={BX_B + MAIN_W + 3.0} z={BZ + 6.2} h={3.0} r={1.0} col="#243a18" />
      <Tree x={BX_B + MAIN_W + 1.4} z={BZ + 7.5} h={2.2} r={0.75} />

      {/* ── Trees — back row ── */}
      <Tree x={2}  z={BZ + MAIN_D + 1.8} h={3.2} r={1.1} col="#1e4016" />
      <Tree x={6}  z={BZ + MAIN_D + 2.2} h={2.8} r={0.95} />
      <Tree x={10} z={BZ + MAIN_D + 1.8} h={3.5} r={1.2} col="#243a18" />
      <Tree x={14} z={BZ + MAIN_D + 2.2} h={2.8} r={0.95} />
      <Tree x={18} z={BZ + MAIN_D + 1.8} h={3.2} r={1.1} col="#1e4016" />
      <Tree x={4}  z={BZ + MAIN_D + 4.0} h={2.4} r={0.8} />
      <Tree x={12} z={BZ + MAIN_D + 4.0} h={2.6} r={0.9} />
      <Tree x={17} z={BZ + MAIN_D + 3.5} h={2.2} r={0.75} />

      {/* ── Trees — in plaza strip between sidewalk and building ── */}
      <Tree x={BX_A + 0.5} z={BZ - 1.2} h={2.0} r={0.60} />
      <Tree x={BX_A + 3.5} z={BZ - 1.0} h={2.2} r={0.68} col="#1e4016" />
      <Tree x={BX_A + 6.5} z={BZ - 1.2} h={1.9} r={0.58} />
      <Tree x={BX_B + 0.8} z={BZ - 1.0} h={2.2} r={0.68} col="#1e4016" />
      <Tree x={BX_B + 3.5} z={BZ - 1.2} h={2.0} r={0.60} />
      <Tree x={BX_B + 6.5} z={BZ - 1.0} h={1.9} r={0.58} />

      {/* ── Benches along plaza ── */}
      <Bench x={BX_A + 1.5} z={comFront - 0.5} />
      <Bench x={BX_A + 4.5} z={comFront - 0.5} />
      <Bench x={BX_B + 1.5} z={comFront - 0.5} />
      <Bench x={BX_B + 4.5} z={comFront - 0.5} />

      {/* ── Light poles along sidewalk ── */}
      <LightPole x={BX_A - 1.0} z={BZ - 3.2} />
      <LightPole x={BX_A + 4.5} z={BZ - 3.2} />
      <LightPole x={cx}          z={BZ - 3.2} />
      <LightPole x={BX_B + 3.5} z={BZ - 3.2} />
      <LightPole x={BX_B + MAIN_W + 1.0} z={BZ - 3.2} />

      {/* ── Light poles back side ── */}
      <LightPole x={BX_A - 1.0} z={BZ + MAIN_D + 1.0} />
      <LightPole x={cx}          z={BZ + MAIN_D + 1.0} />
      <LightPole x={BX_B + MAIN_W + 1.0} z={BZ + MAIN_D + 1.0} />
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  PARKING ZONE
// ─────────────────────────────────────────────────────────────
function ParkingZone({ onClick }) {
  const [hov, setHov] = useState(false)
  const cx = BX_A + (BX_B + MAIN_W - BX_A) / 2
  return (
    <group>
      <mesh
        position={[cx, 0.02, BZ + MAIN_D + 3]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => { e.stopPropagation(); onClick() }}
        onPointerOver={(e) => { e.stopPropagation(); setHov(true) }}
        onPointerOut={() => setHov(false)}
      >
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial color={hov ? '#9ab8aa' : '#8aac9c'} roughness={0.92} />
      </mesh>
      <Html position={[cx, 0.15, BZ + MAIN_D + 3]} center distanceFactor={16}>
        <div onClick={onClick} style={{
          color: '#10b981', fontFamily: 'monospace', fontWeight: 'bold',
          textAlign: 'center', cursor: 'pointer', userSelect: 'none',
          textShadow: '0 0 8px rgba(16,185,129,0.4)',
        }}>
          <div style={{ fontSize: '16px' }}>P</div>
          <div style={{ fontSize: '7px', opacity: 0.7, letterSpacing: '0.1em' }}>B1 ПАРКІНГ</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
//  SCENE
// ─────────────────────────────────────────────────────────────
function Scene({ location, selected, onFloorClick,
                 hoveredA, setHoveredA, hoveredB, setHoveredB,
                 floorStats, onParkingClick }) {

  const centerX = BX_A + ((BX_B + MAIN_W) - BX_A) / 2   // ~9.5
  const floors  = location.buildings.bud_A.floors        // 16

  return (
    <>
      <ambientLight intensity={0.75} color="#c8d8e8" />
      <directionalLight position={[25, 35, 18]} intensity={1.5} color="#fff8f0" castShadow />
      <directionalLight position={[-10, 14, -8]} intensity={0.45} color="#a0b8c8" />
      <directionalLight position={[0, 6, 24]}    intensity={0.18} color="#d0e8d0" />

      {/* Ground — pastel sage green */}
      <mesh position={[centerX, 0, BZ + 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 32]} />
        <meshStandardMaterial color="#a8bca0" roughness={0.95} />
      </mesh>

      <Grid
        position={[centerX, 0.005, BZ + 2]}
        args={[48, 32]}
        cellSize={1} cellThickness={0.3} cellColor="#98ac90"
        sectionSize={4} sectionThickness={0.6} sectionColor="#8a9e84"
        fadeDistance={60} fadeStrength={1.5} infiniteGrid={false}
      />

      {/* Road in front */}
      <Road />

      {/* Surroundings: plaza, trees, benches, lights */}
      <Surroundings />

      {/* Shared commercial base (floors 1-2) */}
      <CommercialBase />

      <ParkingZone onClick={onParkingClick} />

      <Building3D
        defKey="bud_A" def={BUILDING_DEFS.bud_A}
        config={location.buildings.bud_A}
        floorStats={floorStats}
        selected={selected?.buildingId === 'bud_A' ? selected.floor : null}
        onFloorClick={floor => onFloorClick('bud_A', floor)}
        hovered={hoveredA} setHovered={setHoveredA}
      />
      <Building3D
        defKey="bud_B" def={BUILDING_DEFS.bud_B}
        config={location.buildings.bud_B}
        floorStats={floorStats}
        selected={selected?.buildingId === 'bud_B' ? selected.floor : null}
        onFloorClick={floor => onFloorClick('bud_B', floor)}
        hovered={hoveredB} setHovered={setHoveredB}
      />

      <OrbitControls
        target={[centerX, floors / 2, BZ + MAIN_D / 2 - 1]}
        minPolarAngle={0.1} maxPolarAngle={Math.PI / 2 - 0.02}
        minDistance={5} maxDistance={100}
        enablePan enableZoom enableRotate
        dampingFactor={0.08} enableDamping
      />
    </>
  )
}

// ─────────────────────────────────────────────────────────────
//  SLIDE PANEL WRAPPER — absolute overlay, doesn't affect Canvas
// ─────────────────────────────────────────────────────────────
function SlidePanel({ children }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div
      className="absolute right-0 top-0 h-full z-20"
      style={{
        transform: visible ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
        willChange: 'transform',
      }}
    >
      {/* Subtle shadow on left edge */}
      <div className="absolute left-0 top-0 h-full w-6 pointer-events-none"
        style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.35), transparent)' }} />
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  LOCATION VIEW
// ─────────────────────────────────────────────────────────────
export default function LocationView({ units, floorStats, onUnitClick, spots, onSpotClick }) {
  const location = LOCATIONS.park_avenue

  const [selected,    setSelected]    = useState(null)
  const [showParking, setShowParking] = useState(false)
  const [hoveredA,    setHoveredA]    = useState(null)
  const [hoveredB,    setHoveredB]    = useState(null)

  const handleFloorClick = useCallback((buildingId, floor) => {
    setSelected(prev =>
      prev?.buildingId === buildingId && prev?.floor === floor
        ? null : { buildingId, floor }
    )
  }, [])

  if (showParking) {
    return (
      <div className="relative w-full h-full flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-black/60 backdrop-blur-sm z-10">
          <button
            onClick={() => setShowParking(false)}
            className="flex items-center gap-2 text-xs text-zinc-500 hover:text-emerald-400 font-mono uppercase tracking-widest transition-colors"
          >
            ← Park Avenue
          </button>
          <span className="text-zinc-700">|</span>
          <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">B1 · Підземний паркінг</span>
        </div>
        <div className="flex-1 min-h-0">
          <MapView spots={spots} onSpotClick={onSpotClick} />
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div className="absolute inset-0">
        <Canvas
          camera={{ fov: 50, position: [32, 22, 48], near: 0.1, far: 600 }}
          style={{ background: 'linear-gradient(180deg, #c0d0e0 0%, #90a8bc 55%, #708090 100%)' }}
          gl={{ antialias: true }}
        >
          <Scene
            location={location}
            selected={selected}
            onFloorClick={handleFloorClick}
            hoveredA={hoveredA} setHoveredA={setHoveredA}
            hoveredB={hoveredB} setHoveredB={setHoveredB}
            floorStats={floorStats}
            onParkingClick={() => setShowParking(true)}
          />
        </Canvas>

        <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-sm border border-zinc-800/50 rounded-xl p-3 pointer-events-none select-none">
          {[
            { label: 'Вільна',  color: '#52525b' },
            { label: 'Резерв',  color: '#f59e0b' },
            { label: 'Продано', color: '#10b981' },
            { label: 'Оренда',  color: '#3b82f6' },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-2 mb-1.5 last:mb-0">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-xs font-mono text-zinc-500 tracking-wide">{label}</span>
            </div>
          ))}
        </div>

        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none select-none">
          <p className="text-xs font-mono text-zinc-700 tracking-widest uppercase whitespace-nowrap">
            Drag · Rotate &nbsp;·&nbsp; Scroll · Zoom &nbsp;·&nbsp; Click floor · Open
          </p>
        </div>
      </div>

      {selected && (
        <SlidePanel key={`${selected.buildingId}-${selected.floor}`}>
          <FloorPanel
            buildingId={selected.buildingId}
            floor={selected.floor}
            locationConfig={location}
            units={units}
            onUnitClick={onUnitClick}
            onClose={() => setSelected(null)}
          />
        </SlidePanel>
      )}
    </div>
  )
}

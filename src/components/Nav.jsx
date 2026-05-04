import React from 'react'
import { Shield, LayoutDashboard, Map as MapIcon, Building2, LogOut } from 'lucide-react'

export default function Nav({ view, setView, onLogout }) {
  return (
    <nav className="fixed left-0 top-0 bottom-0 w-20 border-r border-zinc-900 bg-black/90 backdrop-blur-xl z-40 flex flex-col items-center py-8 gap-6">
      {/* Logo */}
      <div className="p-3 bg-emerald-500 rounded-2xl mb-2 shadow-[0_0_20px_rgba(16,185,129,0.4)]">
        <Shield size={22} className="text-black" />
      </div>

      <div className="flex flex-col items-center gap-2 flex-1">
        <NavBtn active={view === 'dashboard'} onClick={() => setView('dashboard')} title="Dashboard">
          <LayoutDashboard size={22} />
        </NavBtn>

        <NavBtn active={view === 'map'} onClick={() => setView('map')} title="Map">
          <MapIcon size={22} />
        </NavBtn>

        <NavBtn active={view === 'location'} onClick={() => setView('location')} title="Park Avenue">
          <Building2 size={22} />
        </NavBtn>
      </div>

      <button onClick={onLogout} title="Вийти"
        className="p-4 rounded-2xl text-zinc-700 hover:text-red-400 transition-colors duration-200">
        <LogOut size={20} />
      </button>
    </nav>
  )
}

function NavBtn({ active, onClick, children, title }) {
  return (
    <button onClick={onClick} title={title}
      className={`p-4 rounded-2xl transition-all duration-300 relative group
        ${active ? 'bg-zinc-900 text-emerald-500' : 'text-zinc-700 hover:text-zinc-300 hover:bg-zinc-900/50'}`}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-emerald-500 rounded-full" />
      )}
      {children}
    </button>
  )
}

import React, { useState } from 'react'
import { Shield } from 'lucide-react'

const ACCESS_CODE = '1234'

export default function Login({ onSuccess }) {
  const [code, setCode]     = useState('')
  const [error, setError]   = useState(false)
  const [shake, setShake]   = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    if (code === ACCESS_CODE) {
      onSuccess()
    } else {
      setError(true)
      setShake(true)
      setTimeout(() => setShake(false), 500)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center relative overflow-hidden">
      {/* Dot grid */}
      <div className="fixed inset-0 opacity-10 pointer-events-none dot-grid" />

      {/* Glow orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />

      <div className="animate-slide-up relative w-full max-w-sm mx-4">
        {/* Card */}
        <div className="bg-[#0f0f0f] border border-zinc-800 rounded-[2rem] p-10 shadow-[0_0_80px_rgba(0,0,0,0.6)]">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <div className="p-4 bg-emerald-500 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.5)]">
              <Shield size={28} className="text-black" />
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 text-emerald-500 font-mono text-[10px] tracking-[0.4em] uppercase mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Secure Access
            </div>
            <h1 className="text-3xl font-bold tracking-tighter uppercase italic">
              VS Parking
            </h1>
            <p className="text-zinc-600 text-xs mt-2 tracking-widest uppercase">
              Management System
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold block mb-2 italic">
                Access Code
              </label>
              <input
                type="password"
                value={code}
                onChange={e => { setCode(e.target.value); setError(false) }}
                maxLength={12}
                autoFocus
                placeholder="••••••••"
                className={`w-full bg-zinc-900/80 border rounded-2xl px-5 py-4 font-mono text-lg tracking-widest text-center
                  focus:outline-none transition-all duration-200
                  ${error
                    ? 'border-red-500/60 focus:border-red-500'
                    : 'border-zinc-800 focus:border-emerald-500'
                  }
                  ${shake ? 'animate-[shake_0.4s_ease]' : ''}
                `}
                style={shake ? { animation: 'shake 0.4s ease' } : {}}
              />
              {error && (
                <p className="text-red-400 text-[11px] text-center mt-2 font-mono tracking-wider">
                  Невірний код доступу
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-emerald-500 text-black font-bold uppercase text-[11px] tracking-widest rounded-2xl
                hover:bg-emerald-400 active:scale-[0.98] transition-all duration-200
                shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            >
              Enter System
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%       { transform: translateX(-8px); }
          40%       { transform: translateX(8px); }
          60%       { transform: translateX(-5px); }
          80%       { transform: translateX(5px); }
        }
      `}</style>
    </div>
  )
}

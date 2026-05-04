import React, { useState, useEffect } from 'react'
import {
  X, User, ArrowRightLeft, Check, Bell, LogIn, LogOut,
  Car, DoorOpen, ChevronRight, Send, Phone, Shield
} from 'lucide-react'
import { UNIT_STATUSES, UNIT_STATUS_CONFIG } from '../constants/locations'

// ── Demo access log — seeded by unitId so each flat has unique history ──
function genAccessLog(unitId) {
  const seed  = unitId?.split('').reduce((a, c) => a + c.charCodeAt(0), 0) ?? 0
  const rng   = (n) => ((seed * 9301 + 49297) % 233280) % n

  const devices = [
    { label: 'Вхідні двері · Секція A', icon: DoorOpen },
    { label: 'Паркінг · В\'їзд',        icon: Car      },
    { label: 'Ліфт · Кабіна 1',         icon: Shield   },
    { label: 'Вхідні двері · Секція B', icon: DoorOpen },
    { label: 'Паркінг · Пішохід',       icon: DoorOpen },
  ]
  const times  = ['07:42','08:11','09:14','12:30','18:03','19:55','22:41','23:08']
  const days   = ['Сьогодні','Сьогодні','Вчора','Вчора','Вчора','27.04','27.04','26.04']
  const types  = ['entry','exit','entry','exit','entry','exit','entry','exit']

  return Array.from({ length: 7 }, (_, i) => ({
    id:     i,
    type:   types[(seed + i * 3) % types.length],
    device: devices[(seed + i * 7) % devices.length],
    time:   times[(seed + i * 5) % times.length],
    date:   days[(seed + i * 2) % days.length],
  }))
}

// ── Slide-in wrapper ──
function SideSlide({ children, onClose }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        style={{
          opacity:    visible ? 1 : 0,
          transition: 'opacity 280ms ease',
        }}
        onClick={onClose}
      />
      {/* Panel */}
      <div
        className="fixed right-0 top-0 h-full z-50 flex"
        style={{
          transform:  visible ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform',
        }}
      >
        {/* Shadow strip */}
        <div className="w-8 shrink-0 pointer-events-none"
          style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.3), transparent)' }} />
        {children}
      </div>
    </>
  )
}

export default function UnitModal({ unitId, unitMeta, data, onClose, onSave }) {
  const [isEditing,   setIsEditing]   = useState(false)
  const [notifOpen,   setNotifOpen]   = useState(false)
  const [notifText,   setNotifText]   = useState('')
  const [notifSent,   setNotifSent]   = useState(false)
  const [form, setForm] = useState({
    status: UNIT_STATUSES.AVAILABLE,
    name: '', phone: '', price: '', start: '', end: '', notes: '',
  })

  useEffect(() => {
    if (!unitId) return
    setForm({
      status: data?.status ?? UNIT_STATUSES.AVAILABLE,
      name:   data?.name   ?? '',
      phone:  data?.phone  ?? '',
      price:  data?.price  ?? '',
      start:  data?.start  ?? '',
      end:    data?.end    ?? '',
      notes:  data?.notes  ?? '',
    })
    setIsEditing(false)
    setNotifOpen(false)
    setNotifSent(false)
  }, [unitId, data])

  if (!unitId) return null

  const cfg      = UNIT_STATUS_CONFIG[form.status]
  const log      = genAccessLog(unitId)
  const hasOwner = form.name || form.phone

  function handleSave() { onSave(unitId, form); setIsEditing(false) }

  function handleSendNotif() {
    if (!notifText.trim()) return
    setNotifSent(true)
    setTimeout(() => {
      setNotifOpen(false)
      setNotifSent(false)
      setNotifText('')
    }, 2200)
  }

  return (
    <SideSlide onClose={onClose}>
      <div className="w-[360px] h-full bg-[#090909] border-l border-zinc-800/80 flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="px-6 py-5 border-b border-zinc-800/60 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest
                bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full">
                {unitMeta?.type ?? '—'} · {unitMeta?.area ?? '—'} м²
              </span>
            </div>
            <div className="flex items-center gap-2">
              {!isEditing && (
                <button onClick={() => setIsEditing(true)}
                  title="Редагувати"
                  className="p-2 text-zinc-600 hover:text-emerald-400 hover:bg-zinc-900 rounded-xl transition-colors">
                  <ArrowRightLeft size={15} />
                </button>
              )}
              <button onClick={onClose}
                className="p-2 text-zinc-600 hover:text-white hover:bg-zinc-900 rounded-xl transition-colors">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-4xl font-mono font-bold tracking-tighter leading-none mb-2 italic text-zinc-100">
                {unitMeta?.displayNumber ?? unitId}
              </h2>
              <div className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} animate-pulse`} />
                <span className={`text-[9px] uppercase tracking-[0.3em] font-black ${cfg.text}`}>
                  {cfg.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto min-h-0">

          {!isEditing ? (
            <div className="px-6 py-5 space-y-5">

              {/* Owner card */}
              <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-2xl p-4 space-y-3">
                <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">Власник</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center shrink-0">
                    <User size={15} className="text-zinc-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-200 leading-tight">
                      {form.name || <span className="text-zinc-700 italic text-xs">Не вказано</span>}
                    </p>
                    {form.phone && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <Phone size={10} className="text-zinc-600" />
                        <span className="text-xs font-mono text-zinc-500">{form.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
                {form.price && (
                  <div className="pt-1 border-t border-zinc-800/50">
                    <span className="text-[9px] text-zinc-600 uppercase tracking-widest">Ціна · </span>
                    <span className="text-xs font-mono text-zinc-400">{form.price} ₴</span>
                  </div>
                )}
              </div>

              {/* Send notification */}
              <div className="space-y-2">
                {!notifOpen ? (
                  <button
                    onClick={() => setNotifOpen(true)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl
                      bg-emerald-500/10 border border-emerald-500/20 text-emerald-400
                      hover:bg-emerald-500/18 hover:border-emerald-500/40
                      transition-all text-xs font-mono font-bold uppercase tracking-widest"
                  >
                    <div className="flex items-center gap-2">
                      <Bell size={13} />
                      Надіслати сповіщення
                    </div>
                    <ChevronRight size={13} />
                  </button>
                ) : notifSent ? (
                  /* ── Успішно надіслано ── */
                  <div className="flex flex-col items-center gap-2 py-5 px-4
                    bg-emerald-500/8 border border-emerald-500/20 rounded-2xl">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <Check size={18} className="text-emerald-400" />
                    </div>
                    <p className="text-xs font-mono text-emerald-400 font-bold tracking-widest uppercase">
                      Сповіщення надіслано
                    </p>
                    <p className="text-[10px] text-zinc-600 text-center">
                      {form.name || 'Власнику'} · {new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ) : (
                  /* ── Форма введення ── */
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">
                        Нове сповіщення
                      </p>
                      {form.name && (
                        <span className="text-[9px] text-zinc-600 font-mono">→ {form.name}</span>
                      )}
                    </div>
                    <textarea
                      value={notifText}
                      onChange={e => setNotifText(e.target.value)}
                      rows={3}
                      placeholder="Текст повідомлення..."
                      autoFocus
                      className="w-full bg-zinc-800/60 border border-zinc-700 rounded-xl px-4 py-3
                        text-sm font-mono text-zinc-200 placeholder-zinc-600
                        focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setNotifOpen(false); setNotifText('') }}
                        className="flex-1 py-2.5 rounded-xl text-[9px] font-bold uppercase tracking-widest
                          bg-zinc-800 text-zinc-500 hover:text-zinc-300 border border-zinc-700 transition-colors">
                        Скасувати
                      </button>
                      <button
                        onClick={handleSendNotif}
                        disabled={!notifText.trim()}
                        className="flex-1 py-2.5 rounded-xl text-[9px] font-bold uppercase tracking-widest
                          flex items-center justify-center gap-2 transition-all
                          bg-emerald-500 text-black hover:bg-emerald-400
                          disabled:opacity-40 disabled:cursor-not-allowed
                          shadow-[0_0_16px_rgba(16,185,129,0.2)]">
                        <Send size={12} /> Надіслати
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Access log */}
              <div>
                <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold mb-3">
                  Журнал доступу
                </p>
                <div className="space-y-1">
                  {log.map((e) => {
                    const Icon = e.device.icon
                    const isIn = e.type === 'entry'
                    return (
                      <div key={e.id}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl
                          bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors group">
                        {/* Direction icon */}
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0
                          ${isIn ? 'bg-emerald-500/10' : 'bg-zinc-800'}`}>
                          {isIn
                            ? <LogIn  size={12} className="text-emerald-400" />
                            : <LogOut size={12} className="text-zinc-500" />}
                        </div>
                        {/* Device info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Icon size={10} className="text-zinc-600 shrink-0" />
                            <p className="text-xs text-zinc-400 truncate">{e.device.label}</p>
                          </div>
                          <p className="text-[10px] text-zinc-700 mt-0.5">
                            {isIn ? 'Вхід' : 'Вихід'}
                          </p>
                        </div>
                        {/* Time */}
                        <div className="text-right shrink-0">
                          <p className="text-xs font-mono text-zinc-400">{e.time}</p>
                          <p className="text-[10px] text-zinc-700">{e.date}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>
          ) : (
            /* ── Edit form ── */
            <div className="px-6 py-5 space-y-4">
              <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">Статус</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(UNIT_STATUSES).map(s => (
                  <button key={s}
                    onClick={() => setForm(p => ({ ...p, status: s }))}
                    className={`py-3 rounded-2xl text-[9px] font-bold border transition-all uppercase tracking-wider
                      ${form.status === s
                        ? 'bg-white text-black border-white'
                        : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-600'}`}>
                    {UNIT_STATUS_CONFIG[s].label}
                  </button>
                ))}
              </div>

              <FormInput label="Власник / Покупець" value={form.name}
                onChange={v => setForm(p => ({ ...p, name: v }))} placeholder="ПІБ або компанія" />
              <FormInput label="Телефон" value={form.phone}
                onChange={v => setForm(p => ({ ...p, phone: v }))} placeholder="+380..." />

              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Дата початку" type="date" value={form.start}
                  onChange={v => setForm(p => ({ ...p, start: v }))} />
                <FormInput label="Дата кінця" type="date" value={form.end}
                  onChange={v => setForm(p => ({ ...p, end: v }))} />
              </div>

              <FormInput label="Ціна (грн)" type="number" value={form.price}
                onChange={v => setForm(p => ({ ...p, price: v }))} placeholder="0" />

              <div>
                <label className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold block mb-2">
                  Нотатки
                </label>
                <textarea value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  rows={3} placeholder="Додаткова інформація..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 text-sm
                    font-mono focus:outline-none focus:border-emerald-500 transition-colors
                    resize-none text-zinc-200" />
              </div>

              <div className="flex gap-3 pb-4">
                <button onClick={() => setIsEditing(false)}
                  className="flex-1 py-3.5 bg-zinc-900 text-zinc-500 rounded-2xl font-bold uppercase
                    text-[9px] tracking-widest border border-zinc-800 hover:border-zinc-700 transition-colors">
                  Скасувати
                </button>
                <button onClick={handleSave}
                  className="flex-1 py-3.5 bg-emerald-500 text-black rounded-2xl font-bold uppercase
                    text-[9px] tracking-widest flex items-center justify-center gap-2
                    hover:bg-emerald-400 transition-colors shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                  <Check size={13} /> Зберегти
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SideSlide>
  )
}

function FormInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold block mb-2">
        {label}
      </label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 text-sm font-mono
          focus:outline-none focus:border-emerald-500 transition-colors text-zinc-200" />
    </div>
  )
}

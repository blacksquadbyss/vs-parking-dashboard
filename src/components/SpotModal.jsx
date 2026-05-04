import React, { useState, useEffect } from 'react'
import { X, User, ArrowRightLeft, Check, Info, Shield, Key, Clock, Plus } from 'lucide-react'
import { STATUSES, STATUS_CONFIG } from '../constants/statuses'

export default function SpotModal({ spotId, data, onClose, onSave }) {
  const [isEditing, setIsEditing] = useState(false)
  const [form, setForm] = useState({
    status: STATUSES.EMPTY,
    name:   '',
    tenant: '',
    phone:  '',
    start:  '',
    end:    '',
    price:  '',
    notes:  '',
  })

  useEffect(() => {
    if (!spotId) return
    setForm({
      status: data?.status ?? STATUSES.EMPTY,
      name:   data?.name   ?? spotId,
      tenant: data?.tenant ?? '',
      phone:  data?.phone  ?? '',
      start:  data?.start  ?? '',
      end:    data?.end    ?? '',
      price:  data?.price  ?? '',
      notes:  data?.notes  ?? '',
    })
    setIsEditing(false)
  }, [spotId, data])

  if (!spotId) return null

  const cfg = STATUS_CONFIG[form.status]

  function handleSave() {
    onSave(spotId, form)
    setIsEditing(false)
  }

  function Field({ label, value }) {
    if (!value) return null
    return (
      <div>
        <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold italic mb-1">{label}</p>
        <p className="text-sm text-zinc-300 font-mono">{value}</p>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Card */}
      <div className="relative w-full max-w-md bg-[#0f0f0f] border border-zinc-800 rounded-[2.5rem] shadow-[0_0_60px_rgba(0,0,0,0.6)] overflow-hidden animate-zoom-in">

        {/* Header */}
        <div className="p-8 border-b border-zinc-900">
          <div className="flex justify-between items-center mb-6">
            <span className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
              Spot Profile
            </span>
            <button
              onClick={onClose}
              className="p-2 text-zinc-600 hover:text-white transition-colors rounded-xl hover:bg-zinc-900"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-5xl font-mono font-bold tracking-tighter leading-none mb-3 italic">
                {spotId}
              </h2>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${cfg.dot} animate-pulse`} />
                <p className={`text-xs uppercase tracking-[0.3em] font-black ${cfg.text}`}>
                  {cfg.label}
                </p>
              </div>
            </div>

            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="p-4 bg-emerald-500 rounded-2xl text-black hover:scale-110 hover:bg-emerald-400 transition-all duration-200 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                title="Редагувати"
              >
                <ArrowRightLeft size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-8 max-h-[60vh] overflow-y-auto">
          {!isEditing ? (
            <div className="space-y-6">
              {/* Tenant block */}
              <div className="bg-zinc-900/50 p-6 rounded-3xl border border-zinc-800/50">
                <label className="text-[10px] text-zinc-600 uppercase tracking-widest block mb-4 italic font-bold">
                  Власник / Орендар
                </label>
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-zinc-800 rounded-2xl flex-shrink-0">
                    <User size={18} className="text-zinc-400" />
                  </div>
                  <span className="text-base font-medium text-zinc-200">
                    {form.tenant || form.name || <span className="text-zinc-700 italic">Не вказано</span>}
                  </span>
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-4 px-1">
                <Field label="Телефон"       value={form.phone} />
                <Field label="Ціна (грн/міс)" value={form.price ? `${form.price} ₴` : ''} />
                <Field label="Початок"        value={form.start} />
                <Field label="Кінець"         value={form.end} />
              </div>

              {form.notes && (
                <div className="px-1">
                  <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold italic mb-2">Нотатки</p>
                  <p className="text-sm text-zinc-400 leading-relaxed">{form.notes}</p>
                </div>
              )}

              {form.status === STATUSES.SOLD && (
                <div className="p-5 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl flex gap-4">
                  <Info className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                  <p className="text-[11px] text-zinc-500 leading-normal">
                    Місце зареєстровано як постійна приватна власність.
                  </p>
                </div>
              )}

              {form.status === STATUSES.EMPTY && (
                <div className="text-center py-4 text-zinc-700 font-mono text-xs tracking-widest">
                  — Місце вільне —
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Status picker */}
              <div>
                <label className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold block mb-3">
                  Статус
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(STATUSES).map(s => (
                    <button
                      key={s}
                      onClick={() => setForm(p => ({ ...p, status: s }))}
                      className={`py-3 rounded-2xl text-[10px] font-bold border transition-all uppercase tracking-wider
                        ${form.status === s
                          ? 'bg-white text-black border-white'
                          : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-600'
                        }`}
                    >
                      {STATUS_CONFIG[s].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form fields */}
              <FormInput label="Власник / Орендар"
                value={form.tenant}
                onChange={v => setForm(p => ({ ...p, tenant: v }))}
                placeholder="ПІБ або назва компанії"
              />
              <FormInput label="Телефон"
                value={form.phone}
                onChange={v => setForm(p => ({ ...p, phone: v }))}
                placeholder="+380..."
              />
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Дата початку"
                  type="date"
                  value={form.start}
                  onChange={v => setForm(p => ({ ...p, start: v }))}
                />
                <FormInput label="Дата кінця"
                  type="date"
                  value={form.end}
                  onChange={v => setForm(p => ({ ...p, end: v }))}
                />
              </div>
              <FormInput label="Ціна (грн/міс)"
                type="number"
                value={form.price}
                onChange={v => setForm(p => ({ ...p, price: v }))}
                placeholder="0"
              />
              <div>
                <label className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold block mb-2">Нотатки</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  rows={3}
                  placeholder="Додаткова інформація..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-3 text-sm font-mono
                    focus:outline-none focus:border-emerald-500 transition-colors resize-none text-zinc-200"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-4 bg-zinc-900 text-zinc-500 rounded-2xl font-bold uppercase text-[10px] tracking-widest border border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  Скасувати
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 py-4 bg-emerald-500 text-black rounded-2xl font-bold uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                >
                  <Check size={14} /> Зберегти
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FormInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold block mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-3 text-sm font-mono
          focus:outline-none focus:border-emerald-500 transition-colors text-zinc-200"
      />
    </div>
  )
}

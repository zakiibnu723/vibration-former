import React from 'react'

export interface HourlySlot {
  label: string   // misal '07:00'
  value: number   // QTY_VIBRASI
  badge?: string
}

interface HourlyProductionSectionProps {
  title: string
  slots: HourlySlot[]
}

const HourlyProductionSection: React.FC<HourlyProductionSectionProps> = ({ title, slots }) => {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <h2 className="text-sm font-semibold text-slate-100 mb-3">
        {title}
      </h2>

      <div className="grid grid-cols-4 md:grid-cols-5 gap-2">
        {slots.map((slot, idx) => (
  <div
    key={`${slot.label}-${idx}`}
    className="rounded-xl bg-slate-800/80 border border-slate-700/70 px-3 py-2 text-center flex flex-col gap-0.5"
  >
    <div className="text-[11px] text-slate-300 leading-tight">
      {slot.label}
    </div>

    {/* BADGE */}
    {slot.badge && (
      <div className="mx-auto w-fit text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 leading-none">
        {slot.badge}
      </div>
    )}

    <div className="text-lg font-semibold text-slate-50 leading-tight">
      {slot.value}
    </div>
  </div>
))}


        {slots.length === 0 && (
          <div className="col-span-full text-center text-slate-500 text-xs py-4">
            No hourly data.
          </div>
        )}
      </div>
    </div>
  )
}

export default HourlyProductionSection

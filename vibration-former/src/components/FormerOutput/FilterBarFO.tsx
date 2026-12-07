import type React from 'react'
import { CalendarDays, Building2, Search, Download } from 'lucide-react'
import type { DailyFilterValues } from '@/features/DailyMonitoring/types/DailyMonitoring'
import type { ReactNode } from 'react'

interface FilterBarProps {
  values: DailyFilterValues
  rightContent?: ReactNode
  factories: { value: string; label: string }[]

  onChange: (values: DailyFilterValues) => void
  onLookup: () => void

  // ✅ OPTIONAL EXPORT
  showExport?: boolean
  onExport?: () => void
  exportDisabled?: boolean
}

const FilterBar: React.FC<FilterBarProps> = ({
  values,
  rightContent,
  factories,
  onChange,
  onLookup,
  showExport,
  onExport,
  exportDisabled,
}) => {
  const handleChange =
    (field: keyof DailyFilterValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      onChange({ ...values, [field]: e.target.value })
    }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onLookup()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-4 rounded-2xl border border-white/[0.07] bg-[#0F1623] px-4 py-3.5 shadow-xl shadow-black/20"
    >
      {rightContent}

      {/* Work Date */}
      <div className="flex flex-col gap-1.5">
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          <CalendarDays className="w-3.5 h-3.5 text-sky-400" />
          Work Date
        </label>
        <input
          type="date"
          value={values.workDate}
          onChange={handleChange('workDate')}
          className="h-9 rounded-xl border border-white/[0.1] bg-slate-950/70 px-3 text-xs font-medium text-slate-100
                     focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500
                     [color-scheme:dark] transition-colors"
        />
      </div>

      {/* Factory */}
      <div className="flex flex-col gap-1.5">
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          <Building2 className="w-3.5 h-3.5 text-sky-400" />
          Factory
        </label>
        <select
          value={values.factory}
          onChange={handleChange('factory')}
          className="h-9 min-w-[180px] rounded-xl border border-white/[0.1] bg-slate-950/70 px-3 text-xs font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors cursor-pointer"
        >
          {factories.map((f) => (
            <option key={f.value} value={f.value} className="bg-slate-900">
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* ACTIONS (Lookup + Export) */}
      <div className="ml-auto flex items-center gap-2.5">
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 h-9 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] px-4 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 focus:outline-none focus:ring-2 focus:ring-sky-400 transition-all cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Lookup</span>
        </button>

        {showExport && onExport && (
          <button
            type="button"
            onClick={onExport}
            disabled={exportDisabled}
            className="inline-flex items-center justify-center gap-2 h-9 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 px-4 text-xs font-semibold text-emerald-300 disabled:opacity-50 focus:outline-none transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
        )}
      </div>
    </form>
  )
}

export default FilterBar

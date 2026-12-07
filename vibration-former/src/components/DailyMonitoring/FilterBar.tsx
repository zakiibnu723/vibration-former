import type React from 'react'
import { CalendarDays, Building2, Search, Download } from 'lucide-react'
import type { DailyFilterValues } from '@/features/DailyMonitoring/types/DailyMonitoring'

interface FilterBarProps {
  values: DailyFilterValues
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
      className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3"
    >
      {/* Work Date */}
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-300 uppercase tracking-wide">
          <CalendarDays className="w-4 h-4" />
          Work Date
        </label>
        <input
          type="date"
          value={values.workDate}
          onChange={handleChange('workDate')}
          className="h-10 rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100
                     focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500
                     [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:filter-invert [&::-webkit-calendar-picker-indicator]:opacity-90"
        />
      </div>

      {/* Factory */}
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-300 uppercase tracking-wide">
          <Building2 className="w-4 h-4" />
          Factory
        </label>
        <select
          value={values.factory}
          onChange={handleChange('factory')}
          className="h-10 min-w-[180px] rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
        >
          {factories.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* ACTIONS (Lookup + Export) */}
      <div className="ml-auto flex items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-900/40 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 focus:ring-offset-slate-900"
        >
          <Search className="w-4 h-4" />
          Lookup
        </button>

        {showExport && onExport && (
          <button
            type="button"
            onClick={onExport}
            disabled={exportDisabled}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-900/40 hover:bg-emerald-600 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-slate-900"
          >
            <Download className="w-4 h-4" />
            Export Excel
          </button>
        )}
      </div>
    </form>
  )
}

export default FilterBar

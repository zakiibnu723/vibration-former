import { Building2, RefreshCw } from 'lucide-react'

type Props = {
  factory: string
  factories: { value: string; label: string }[]
  onChange: (factory: string) => void
  onLookup: () => void
  loading?: boolean
}

const FactoryFilter = ({ factory, factories, onChange, onLookup, loading }: Props) => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex items-center">
        <Building2 className="w-4 h-4 text-sky-400 absolute left-3 pointer-events-none" />
        <select
          value={factory}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 pl-9 pr-8 rounded-xl bg-[#0F1623] border border-white/[0.1] hover:border-sky-500/40 focus:border-sky-500 text-xs font-semibold text-slate-100 focus:outline-none transition-colors cursor-pointer"
        >
          {factories.map((f) => (
            <option key={f.value} value={f.value} className="bg-slate-900">
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={onLookup}
        disabled={loading}
        className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] disabled:opacity-60 text-slate-950 font-semibold text-xs shadow-lg shadow-sky-500/20 transition-all cursor-pointer"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        <span>{loading ? 'Syncing...' : 'Refresh'}</span>
      </button>
    </div>
  )
}

export default FactoryFilter
import { useState, useMemo } from 'react'
import { Search, CheckCircle2, AlertTriangle, XCircle, Cpu, X } from 'lucide-react'
import type { CBStatusRow } from '@/features/StatusSummary/types/StatusSummary'

type Props = {
  rows: CBStatusRow[]
  loading: boolean
  selectedStatus: string | null
  onSelectStatus: (status: string | null) => void
}

const CBStatusTable = ({
  rows,
  loading,
  selectedStatus,
  onSelectStatus,
}: Props) => {
  const [searchQuery, setSearchQuery] = useState('')

  const totalCount = rows.length
  const totalActive = rows.filter(r => r.STATUS?.trim().toUpperCase() === 'ACTIVE').length
  const totalNoData = rows.filter(r => r.STATUS?.trim().toUpperCase() === 'NO DATA').length
  const totalDead = rows.filter(r => r.STATUS?.trim().toUpperCase() === 'DEAD').length

  const pct = (val: number) => (totalCount > 0 ? Math.round((val / totalCount) * 100) : 0)

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rows.filter((r) => {
      const matchStatus = selectedStatus
        ? r.STATUS?.trim().toUpperCase() === selectedStatus.trim().toUpperCase()
        : true
      const matchSearch = q
        ? String(r.DEVICE_ID).toLowerCase().includes(q) ||
          (r.Machine_Name || '').toLowerCase().includes(q)
        : true
      return matchStatus && matchSearch
    })
  }, [rows, selectedStatus, searchQuery])

  const handleCardClick = (status: string) => {
    if (selectedStatus === status) {
      onSelectStatus(null)
    } else {
      onSelectStatus(status)
    }
  }

  const cards = [
    {
      key: 'ACTIVE',
      label: 'Active',
      count: totalActive,
      percent: pct(totalActive),
      desc: 'Button data received < 10m',
      icon: CheckCircle2,
      activeBorder: 'border-emerald-400/60 bg-emerald-500/15 ring-1 ring-emerald-400/40',
      idleBorder: 'border-white/[0.07] bg-[#0F1623] hover:border-emerald-500/35 hover:bg-emerald-500/[0.06]',
      textAccent: 'text-emerald-400',
      barColor: 'bg-emerald-400',
    },
    {
      key: 'NO DATA',
      label: 'No Data (Ping Only)',
      count: totalNoData,
      percent: pct(totalNoData),
      desc: 'Ping received < 10m, no button press',
      icon: AlertTriangle,
      activeBorder: 'border-amber-400/60 bg-amber-500/15 ring-1 ring-amber-400/40',
      idleBorder: 'border-white/[0.07] bg-[#0F1623] hover:border-amber-500/35 hover:bg-amber-500/[0.06]',
      textAccent: 'text-amber-400',
      barColor: 'bg-amber-400',
    },
    {
      key: 'DEAD',
      label: 'Offline / Dead',
      count: totalDead,
      percent: pct(totalDead),
      desc: 'No data or ping > 10m',
      icon: XCircle,
      activeBorder: 'border-rose-400/60 bg-rose-500/15 ring-1 ring-rose-400/40',
      idleBorder: 'border-white/[0.07] bg-[#0F1623] hover:border-rose-500/35 hover:bg-rose-500/[0.06]',
      textAccent: 'text-rose-400',
      barColor: 'bg-rose-400',
    },
  ]

  return (
    <div className="space-y-5">
      {/* INTERACTIVE BENTO KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Devices Card */}
        <div
          onClick={() => onSelectStatus(null)}
          className={`cursor-pointer rounded-2xl border p-4 transition-all duration-150 ${
            selectedStatus === null
              ? 'border-sky-400/60 bg-sky-500/10 ring-1 ring-sky-400/30'
              : 'border-white/[0.07] bg-[#0F1623] hover:border-sky-500/35'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Devices
            </span>
            <Cpu className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-white tabular-nums">{totalCount}</span>
            <span className="text-xs font-semibold text-sky-300 tabular-nums">
              {pct(totalActive)}% Healthy
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Click any card to filter table
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
            <div className="bg-emerald-400 h-full transition-all" style={{ width: `${pct(totalActive)}%` }} />
            <div className="bg-amber-400 h-full transition-all" style={{ width: `${pct(totalNoData)}%` }} />
            <div className="bg-rose-400 h-full transition-all" style={{ width: `${pct(totalDead)}%` }} />
          </div>
        </div>

        {/* 3 Status Cards */}
        {cards.map((c) => {
          const Icon = c.icon
          const isSelected = selectedStatus === c.key
          return (
            <div
              key={c.key}
              onClick={() => handleCardClick(c.key)}
              className={`cursor-pointer rounded-2xl border p-4 transition-all duration-150 ${
                isSelected ? c.activeBorder : c.idleBorder
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold uppercase tracking-wider ${c.textAccent}`}>
                  {c.label}
                </span>
                <div className="flex items-center gap-1.5">
                  {isSelected && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/10 text-white">
                      Filtered
                    </span>
                  )}
                  <Icon className={`w-4 h-4 ${c.textAccent}`} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-bold text-white tabular-nums">{c.count}</span>
                <span className="text-xs font-medium text-slate-400 tabular-nums">
                  {c.percent}%
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400 truncate">{c.desc}</p>
              <div className="mt-3 h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`${c.barColor} h-full rounded-full transition-all duration-300`}
                  style={{ width: `${c.percent}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* DETAIL TABLE CONTAINER */}
      <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl overflow-hidden shadow-xl shadow-black/20">
        {/* Table Toolbar */}
        <div className="px-4 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3 bg-slate-900/40">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search device ID or machine..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-slate-950/70 border border-white/[0.08] focus:border-sky-500 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>
              Showing <strong className="text-white tabular-nums">{filteredRows.length}</strong> of{' '}
              <strong className="text-slate-200 tabular-nums">{rows.length}</strong> devices
            </span>
            {selectedStatus && (
              <button
                onClick={() => onSelectStatus(null)}
                className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 font-semibold transition-colors"
              >
                Clear Filter ({selectedStatus})
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Sticky Table */}
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-white/[0.07] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Device ID</th>
                <th className="px-4 py-3">Machine</th>
                <th className="px-4 py-3">Last Button Data</th>
                <th className="px-4 py-3">Last Heartbeat Ping</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.05]">
              {loading && (
                <>
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <tr key={`skel-${idx}`} className="border-b border-white/[0.04]">
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-14 rounded bg-slate-800/80 animate-pulse" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-24 rounded bg-slate-800/80 animate-pulse" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-32 rounded bg-slate-800/70 animate-pulse" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-3.5 w-32 rounded bg-slate-800/70 animate-pulse" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="h-5 w-16 rounded-full bg-slate-800/80 animate-pulse ml-auto" />
                      </td>
                    </tr>
                  ))}
                </>
              )}

              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                    No devices found{selectedStatus ? ` for status "${selectedStatus}"` : ''}.
                  </td>
                </tr>
              )}

              {!loading &&
                filteredRows.map((r) => {
                  const st = r.STATUS?.trim().toUpperCase()
                  const pillClass =
                    st === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : st === 'NO DATA'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  const dotClass =
                    st === 'ACTIVE'
                      ? 'bg-emerald-400'
                      : st === 'NO DATA'
                      ? 'bg-amber-400'
                      : 'bg-rose-400'

                  return (
                    <tr
                      key={`${r.DEVICE_ID}-${r.Machine_Name}-${r.STATUS}`}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-sky-300 tabular-nums">
                        #{r.DEVICE_ID}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-100 text-xs">
                        {r.Machine_Name}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-300 tabular-nums">
                        {r.LAST_BUTTON || <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-300 tabular-nums">
                        {r.LAST_PING || <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${pillClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          {r.STATUS}
                        </span>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default CBStatusTable
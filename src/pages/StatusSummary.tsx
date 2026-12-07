import { useEffect, useState } from 'react'
import { Activity } from 'lucide-react'

import FactoryFilter from '@/components/StatusSummary/SimpleFilter'
import CBStatusTable from '@/components/StatusSummary/StatusSummaryTable'

import { getCBStatusRealtime } from '@/features/StatusSummary/api/StatusSummary'
import type { CBStatusRow } from '@/features/StatusSummary/types/StatusSummary'

const officeOptions = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
]

const StatusSummary = () => {
  const [factory, setFactory] = useState('YONGJIN 2')

  const [rows, setRows] = useState<CBStatusRow[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<string | null>('ACTIVE') // <-- Set default ke 'ACTIVE'
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      const data = await getCBStatusRealtime(factory)
      setRows(data)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.error(err)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()

    const interval = setInterval(fetchData, 60000)
    return () => clearInterval(interval)
  }, [factory])

  return (
    <div className="space-y-5 animate-fadeIn">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-xl shadow-black/20">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/10 border border-sky-500/30 flex items-center justify-center shadow-inner">
            <Activity className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                CB Status Summary
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-pulse" />
                Live 60s
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time ESP32 heartbeat &amp; button telemetry (10-minute activity window)
              {lastUpdated && (
                <span className="text-slate-500"> · Updated {lastUpdated}</span>
              )}
            </p>
          </div>
        </div>

        <FactoryFilter
          factory={factory}
          factories={officeOptions}
          onChange={setFactory}
          onLookup={fetchData}
          loading={loading}
        />
      </header>

      <CBStatusTable
        rows={rows}
        loading={loading}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
      />
    </div>
  )
}

export default StatusSummary
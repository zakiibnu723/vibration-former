// src/pages/DailyMonitoring.tsx
import type React from 'react'
import { useState } from 'react'
import { Activity } from 'lucide-react'
import FilterBar from '../components/DailyMonitoring/FilterBar'
import MachineSummaryTable from '../components/DailyMonitoring/MachineSummaryTable'
import OutputSection from '../components/DailyMonitoring/OutputSection'
import MachineDetailView from '../components/DailyMonitoring/MachineDetailView'
import { BASE_API_URL2 } from '@/config/api';
import type { DailyFilterValues, MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'

const factories = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
]

type ViewMode = 'summary' | 'detail'

const DailyMonitoring: React.FC = () => {
  const [filters, setFilters] = useState<DailyFilterValues>({
    workDate: new Date().toISOString().slice(0, 10),
    factory: factories[0]?.value ?? '',
    factory2: '',
  })

  const [machineSummaries, setMachineSummaries] = useState<MachineSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('summary')
  const [selectedMachine, setSelectedMachine] = useState<MachineSummary | null>(null)

  const handleLookup = async () => {
    const factoryMap: Record<string, string> = {
      'YONGJIN 1': 'YONGJIN 1',
      'YONGJIN 2': 'YONGJIN 2',
      'YONGJIN 3': 'YONGJIN 3',
    }

    const factoryKey = filters.factory
    const factory = factoryMap[factoryKey]
    let factory2 = factory

    if (factoryKey === 'YONGJIN 3') {
      factory2 = ''
    }

    const officeCode = factoryKey  // OfficeCode = value dropdown asli

    const url =
      `${BASE_API_URL2}/GetVibOutputSummary` +
      `?OfficeCode=${encodeURIComponent(officeCode)}` +
      `&startDate=${encodeURIComponent(filters.workDate)}` +
      `&factory=${encodeURIComponent(factory)}` +
      `&factory2=${encodeURIComponent(factory2)}`

    try {
      setLoading(true)
      const res = await fetch(url)
      const data = await res.json()

      const mapped: MachineSummary[] = data.map((item: any) => ({
        id: item.machine_name,
        machineName: item.machine_name,
        dayTarget: Number(item.Target_TSS_Siang),
        dayQtyVibration: Number(item.TSS_Vibration),
        dayRatioOperation: Number(item.DayRatio),
        nightTarget: Number(item.Target_TSM_Malam),
        nightQtyVibration: Number(item.TSM_Vibration),
        nightRatioOperation: Number(item.NightRatio),
      }))

      setMachineSummaries(mapped)
    } finally {
      setLoading(false)
    }
  }

  const handleRowClick = (row: MachineSummary) => {
    setSelectedMachine(row)
    setViewMode('detail')
  }

  const handleBackToSummary = () => {
    setSelectedMachine(null)
    setViewMode('summary')
  }

  if (viewMode === 'detail' && selectedMachine) {
    const factoryKey = filters.factory
    const factoryMap: Record<string, string> = {
      //'YONGJIN 1': 'yongjin 1',
      'YONGJIN 2': 'yongjin 2',
      'YONGJIN 3': 'yongjin 3',
    }

    const factory = factoryMap[factoryKey]
    let factory2 = factory
    if (factoryKey === 'YONGJIN 3') factory2 = ''

    return (
      <MachineDetailView
        machine={selectedMachine}
        workDate={filters.workDate}
        factory={factory}
        factory2={factory2}
        officeCode={factoryKey}      
        onBack={handleBackToSummary}
      />
    )
  }

 return (
  <div className="space-y-6">
    {/* HEADER */}
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-sky-500 flex items-center justify-center shadow-md shadow-sky-900/40">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-sky-100">
            Former Vibration Daily Monitoring
          </h1>
          <p className="text-sm text-slate-400">
            Daily Machine Output Summary &amp; Distribution
          </p>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 text-xs text-emerald-300">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        Realtime
      </div>
    </header>

    {/* FILTER */}
    <FilterBar
      values={filters}
      factories={factories}
      onChange={setFilters}
      onLookup={handleLookup}
    />

    {/* OUTPUT SECTION – MUNCUL SETELAH ADA DATA */}
    {machineSummaries.length > 0 && (
      <section className="grid gap-6 lg:grid-cols-2">
        <OutputSection
            data={machineSummaries}
            mode="highest"
            onSelect={handleRowClick}
          />

          <OutputSection
            data={machineSummaries}
            mode="lowest"
            onSelect={handleRowClick}
          />

      </section>
    )}

    {/* TABLE */}
    {loading ? (
      <div className="text-center text-slate-400">Loading...</div>
    ) : (
      <MachineSummaryTable
        rows={machineSummaries}
        onRowClick={handleRowClick}
      />
    )}
  </div>
)

}

export default DailyMonitoring

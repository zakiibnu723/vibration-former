import type React from 'react'
import { useState } from 'react'
import { Activity } from 'lucide-react'

import FilterBar from '@/components/HistoricalMonitoring/FilterBar'
import MachineSummaryTable from '@/components/DailyMonitoring/MachineSummaryTable'
import OutputSection from '@/components/DailyMonitoring/OutputSection'
import MachineDetailHistoryView
  from '@/components/HistoricalMonitoring/MachineDetailHistoryView'
  

import { getHistoricalSummary } from '@/features/HistoricalMonitoring/api/HistoricalMonitoring'
import type { HistoricalFilterValues } from '@/features/HistoricalMonitoring/types/HistoricalMonitoring'

import type { MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'

const factories = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
]

type ViewMode = 'summary' | 'detail'

const HistoricalMonitoring: React.FC = () => {
  const [filters, setFilters] = useState<HistoricalFilterValues>({
    startDate: '',
    endDate: '',
    factory: factories[0].value,
    factory2: '',
  })

  const [machineSummaries, setMachineSummaries] = useState<MachineSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('summary')
  const [selectedMachine, setSelectedMachine] = useState<MachineSummary | null>(null)

  // ============================
  // LOOKUP (HISTORICAL API)
  // ============================
  const handleLookup = async () => {
    if (!filters.startDate || !filters.endDate) return

    const factoryKey = filters.factory
    const factoryMap: Record<string, string> = {
      'YONGJIN 1': 'YONGJIN 1',
      'YONGJIN 2': 'YONGJIN 2',
      'YONGJIN 3': 'YONGJIN 3',
    }

    const factory = factoryMap[factoryKey]
    const factory2 = factoryKey === 'YONGJIN 3' ? '' : factory

    try {
      setLoading(true)

      const data = await getHistoricalSummary({
        officeCode: factoryKey,
        startDate: filters.startDate,
        endDate: filters.endDate,
        factory,
        factory2,
      })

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
    } catch (err: any) {
      alert(err.message)
      setMachineSummaries([])
    } finally {
      setLoading(false)
    }
  }

  // ============================
  // TABLE / CHART INTERACTION
  // ============================
  const handleRowClick = (row: MachineSummary) => {
    setSelectedMachine(row)
    setViewMode('detail')
  }

  const handleBack = () => {
    setSelectedMachine(null)
    setViewMode('summary')
  }

  // ============================
  // DETAIL VIEW
  // ============================
  if (viewMode === 'detail' && selectedMachine) {
    //const factoryKey = filters.factory
   // const factoryMap: Record<string, string> = {
      //'YONGJIN 2': 'yongjin 2',
      //'YONGJIN 3': 'yongjin 3',
   //}

    //const factory = factoryMap[factoryKey]
    //const factory2 = factoryKey === 'YONGJIN 3' ? '' : factory

   return (
    <MachineDetailHistoryView
      machine={selectedMachine}
      startDate={filters.startDate}
      endDate={filters.endDate}
      officeCode={filters.factory}
      onBack={handleBack}
    />
  )
  }

  // ============================
  // SUMMARY VIEW
  // ============================
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-indigo-500 flex items-center justify-center">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-sky-100">
            Former Vibration Historical Monitoring
          </h1>
          <p className="text-sm text-slate-400">
            Historical Machine Output Summary (Range Date)
          </p>
        </div>
      </header>

      {/* FILTER */}
      <FilterBar
        values={filters}
        factories={factories}
        onChange={setFilters}
        onLookup={handleLookup}
      />

      {/* TOP 10 HIGHEST & LOWEST */}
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

export default HistoricalMonitoring

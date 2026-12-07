import { useState, useEffect, useMemo } from 'react'
import { Activity, Table2, BarChart3, Cpu, Layers, Gauge, CheckCircle2 } from 'lucide-react'

import FilterBar from '@/components/DailyMonitoring/FilterBar'
import ButtonSummaryTable from '@/components/ButtonSummary/ButtonSummaryTable'
import ButtonAchChart from '@/components/ButtonSummary/ButtonAchChart'
import ButtonTrendChart from '@/components/ButtonSummary/ButtonTrendChart'
import ButtonTrend5MonthChart from '@/components/ButtonSummary/ButtonTrend5MonthChart'

import MachineDetailView from '@/components/DailyMonitoring/MachineDetailView'
import { getButtonSummary, getButtonTrend, getButtonSummaryForOutput } from '@/features/ButtonSummary/api/ButtonSummary'
import type { ButtonSummaryRow2, ButtonSummaryResponse } from '@/features/ButtonSummary/types/ButtonSummary'

const officeOptions = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
]
type ViewMode = 'summary' | 'detail'

// Transform new API response to ButtonSummaryRow2 format
const transformApiResponseToRows = (
  response: ButtonSummaryResponse,
  outputData?: any
): ButtonSummaryRow2[] => {
  const rows: ButtonSummaryRow2[] = []

  // If main API data is empty, use output API data directly
  if (!response.data || response.data.length === 0) {
    if (outputData?.data) {
      outputData.data.forEach((machine: any) => {
        machine.shifts.forEach((shift: any) => {
          rows.push({
            Col_Line: machine.assembly_line || '',
            DEVICE_ID: parseInt(machine.device_id),
            Machine_Name: machine.machine_name,
            STYLE: machine.style || '',
            PART: undefined,
            SHIFT_NAME: shift.shift_name,
            OPERATOR_NIK: shift.operator_nik || '',
            OPERATOR_NAME: shift.operator_name || '',
            QtyManual: shift.qty_manual || 0,
            TOTAL_BUTTON: shift.qty_manual || 0,
            AVG_BUTTON: shift.avg_button || 0,
            TARGET_BUTTON: shift.target_button || 0,
            TARGET_PER_HOUR: shift.target_per_hour || 0,
            ACHIEVEMENT: shift.achievement || 0,
            WORK_STATUS: machine.work_status || 'NO_DATA'
          })
        })
      })
    }
    return rows
  }

  // Check if main API has data (total_rows > 0)
  const hasMainApiData = response.total_rows && response.total_rows > 0

  // If main API has no data, use second API data entirely
  if (!hasMainApiData && outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        rows.push({
          Col_Line: machine.assembly_line || '',
          DEVICE_ID: parseInt(machine.device_id),
          Machine_Name: machine.machine_name,
          STYLE: machine.style || '',
          PART: undefined,
          SIZE: undefined,
          PO_NO: undefined,
          SHIFT_NAME: shift.shift_name,
          OPERATOR_NIK: shift.operator_nik || '',
          OPERATOR_NAME: shift.operator_name || '',
          QtyManual: shift.qty_manual || 0,
          TOTAL_BUTTON: shift.qty_manual || 0,
          AVG_BUTTON: shift.avg_button || 0,
          TARGET_BUTTON: shift.target_button || 0,
          TARGET_PER_HOUR: shift.target_per_hour || 0,
          TARGET_BUTTON_SCHEDULE: undefined,
          TARGET_PER_HOUR_SCHEDULE: undefined,
          ACHIEVEMENT: shift.achievement || 0,
          WORK_STATUS: machine.work_status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: undefined,
          TARGET_PER_HOUR_ORIGINAL: undefined,
          ACHIEVEMENT_ORIGINAL: undefined
        })
      })
    })
    return rows
  }

  // Create a map for quick lookup of output data by machine and shift
  const outputMap = new Map<string, any>()
  if (outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        const key = `${machine.machine_name}_${shift.shift_name}`
        outputMap.set(key, {
          total_button: shift.total_button,
          avg_button: shift.avg_button,
          qty_manual: shift.qty_manual
        })
      })
    })
  }

  response.data.forEach(machine => {
    machine.shifts.forEach(shift => {
      shift.records.forEach(record => {
        const shiftName = record.work_shift === 'DAY' ? 'DAY' : 'NIGHT'
        const key = `${record.line_machine_name}_${shiftName}`
        const outputInfo = outputMap.get(key)

        const manualQty = Number(record.output_qty_manual) || 0
        const effectiveOutput = manualQty > 0 ? manualQty : (record.output_qty || outputInfo?.qty_manual || 0)
        const dailyTarget = Number(record.daily_target) || 0
        const effectivePrd =
          manualQty > 0 && dailyTarget > 0
            ? Number(((manualQty / dailyTarget) * 100).toFixed(1))
            : record.productivity

        rows.push({
          Col_Line: record.line_assembly,
          DEVICE_ID: parseInt(record.line_machine),
          Machine_Name: record.line_machine_name,
          STYLE: record.style_no,
          PART: record.part,
          SIZE: record.size,
          PO_NO: record.po_no,
          SHIFT_NAME: shiftName,
          OPERATOR_NIK: record.raw_data?.EMPL_NMBR || record.operator_id,
          OPERATOR_NAME: record.raw_data?.OPR_NAME || record.operator_name,
          QtyManual: effectiveOutput,
          TOTAL_BUTTON: effectiveOutput,
          AVG_BUTTON: outputInfo?.avg_button ?? (shift.total_output > 0 ? shift.total_output / shift.records.length : 0),
          TARGET_BUTTON: record.daily_target,
          TARGET_PER_HOUR: record.hourly_target,
          TARGET_BUTTON_SCHEDULE: record.daily_target_schedule,
          TARGET_PER_HOUR_SCHEDULE: record.hourly_target_schedule,
          ACHIEVEMENT: effectivePrd,
          WORK_STATUS: record.raw_data?.Status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: record.daily_target_original,
          TARGET_PER_HOUR_ORIGINAL: record.hourly_target_original,
          ACHIEVEMENT_ORIGINAL: record.productivity_original
        })
      })
    })
  })

  return rows
}

const LOCAL_STORAGE_KEY = 'button_summary_filters'

const getInitialFilters = () => {
  if (typeof window !== 'undefined') {
    const savedFilters = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (savedFilters) {
      try {
        return JSON.parse(savedFilters)
      } catch (error) {
        console.error("Failed to parse filters from localStorage", error)
      }
    }
  }
  // Nilai fallback jika pertama kali dibuka atau tidak ada data di localStorage
  return {
    workDate: new Date().toISOString().slice(0, 10),
    factory: 'YONGJIN 2',
  }
}

const ButtonSummary = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('summary')
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null)
  const handleRowClick = (machine: string) => {
    setSelectedMachine(machine)
    setViewMode('detail')
  }
  const [filterValues, setFilterValues] = useState(getInitialFilters)
  //const [autoRefresh, setAutoRefresh] = useState(true)
  const [rows, setRows] = useState<ButtonSummaryRow2[] | ButtonSummaryResponse>([])
  const [outputData, setOutputData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [trendRows, setTrendRows] = useState<any[]>([])
  //const [trendLoading, setTrendLoading] = useState(false)
  // const [trendMode, setTrendMode] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY')
  const [trendMachine] = useState<number | null>(null)
  const [trendShift, setTrendShift] = useState({day: true, night: true, both: true})
  const [filters, setFilters] = useState<{
    device?: string
    machine?: string[]
  }>({})

  const [activeTab, setActiveTab] = useState<'table' | 'analytics'>('table')
  
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filterValues))
  }, [filterValues])
  const handleFilterChange = (newValues: typeof filterValues) => {
    setFilterValues(newValues)
  }
  const today = new Date()
  const threeDaysAgo = new Date()
  threeDaysAgo.setDate(today.getDate() - 2)

  const [trendStartDate, setTrendStartDate] = useState(threeDaysAgo.toISOString().slice(0, 10))
  const [trendEndDate, setTrendEndDate] = useState(today.toISOString().slice(0, 10))
  const [trendGroupBy, setTrendGroupBy] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY')
  const [trend5MonthRows, setTrend5MonthRows] = useState<any[]>([])
  //const [trend5Monthoading, setTrend5MonthLoading] = useState(false)
  const fetchData = async () => {
    try {
      setLoading(true)
      const [mainData, outputApiResponse] = await Promise.all([
        getButtonSummary(filterValues.factory, filterValues.workDate),
        getButtonSummaryForOutput(filterValues.factory, filterValues.workDate)
      ])
      setRows(mainData)
      setOutputData(outputApiResponse)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.error(err)
      setRows([])
      setOutputData(null)
    } finally {
      setLoading(false)
    }
  }
  const getRowsAsArray = (): ButtonSummaryRow2[] => {
    if (Array.isArray(rows)) {
      return rows
    }
    return transformApiResponseToRows(rows, outputData)
  }
  const fetchTrend = async () => {
    try {
      const data = await getButtonTrend(
        filterValues.factory,
        'WEEKLY',
        'BOTH',
        trendMachine ?? undefined,
        trendStartDate,
        trendEndDate,
        trendGroupBy
      )
      //console.log('trend data:', data)
      setTrendRows(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setTrendRows([])
    }
  }

  const fetchTrend5Month = async () => {
    try {
      //setTrend5MonthLoading(true)
      const data = await getButtonTrend(
        filterValues.factory,
        '5MONTH',
        'BOTH',
        trendMachine ?? undefined
      )
      setTrend5MonthRows(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setTrend5MonthRows([])
    } finally {
      //setTrend5MonthLoading(false)
    }
  }
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const handleLookup = () => {
    fetchData()
    fetchTrend()
    fetchTrend5Month()
  }
  //useEffect(() => {
   // if (!autoRefresh) return
   // const interval = setInterval(fetchData, 60000)
   // return () => clearInterval(interval)
  //}, [filterValues, autoRefresh])
  useEffect(() => {
    fetchTrend()
    fetchTrend5Month()
  }, [
    trendStartDate,
    trendEndDate,
    trendGroupBy,
    trendMachine,
    filterValues.factory
  ])

  if (viewMode === 'detail' && selectedMachine) {
    const machineRows = getRowsAsArray().filter((r: ButtonSummaryRow2) => r.Machine_Name === selectedMachine)
    if (machineRows.length === 0) return null
    const dayRow = machineRows.find((r: ButtonSummaryRow2) => r.SHIFT_NAME === 'DAY')
    const nightRow = machineRows.find((r: ButtonSummaryRow2) => r.SHIFT_NAME === 'NIGHT')
    return (
      <MachineDetailView
        machine={{
          id: selectedMachine,
          machineName: selectedMachine,
          dayTarget: Number(dayRow?.TARGET_BUTTON ?? 0),
          dayQtyVibration: Number(dayRow?.TOTAL_BUTTON ?? 0),
          dayRatioOperation: Number(dayRow?.ACHIEVEMENT ?? 0),
          nightTarget: Number(nightRow?.TARGET_BUTTON ?? 0),
          nightQtyVibration: Number(nightRow?.TOTAL_BUTTON ?? 0),
          nightRatioOperation: Number(nightRow?.ACHIEVEMENT ?? 0),
        }}
        workDate={filterValues.workDate}
        factory={filterValues.factory.toLowerCase()}
        factory2=""
        officeCode={filterValues.factory}
        source="button"
        onBack={() => setViewMode("summary")}
      />
    )
  }

  const summaryRows = useMemo(() => getRowsAsArray(), [rows, outputData])
  const kpiStats = useMemo(() => {
    const machines = new Set(summaryRows.map((r) => r.Machine_Name).filter(Boolean)).size
    const totalOutput = summaryRows.reduce((acc, r) => acc + (Number(r.TOTAL_BUTTON) || 0), 0)
    const totalTarget = summaryRows.reduce((acc, r) => acc + (Number(r.TARGET_BUTTON) || 0), 0)
    const avgPrd =
      summaryRows.length > 0
        ? summaryRows.reduce((acc, r) => acc + (Number(r.ACHIEVEMENT) || 0), 0) / summaryRows.length
        : 0
    const scheduledCount = summaryRows.filter((r) => Number(r.TARGET_BUTTON) > 0).length
    return { machines, totalOutput, totalTarget, avgPrd, scheduledCount }
  }, [summaryRows])

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* HEADER */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-xl shadow-black/20">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/10 border border-sky-500/30 flex items-center justify-center shadow-inner">
            <Activity className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Data Matching by Button
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare physical CB counter output vs SCD schedule &amp; vibration target
              {lastUpdated && (
                <span className="text-slate-500"> · Updated {lastUpdated}</span>
              )}
            </p>
          </div>
        </div>

        {/* View Switcher Pill */}
        <div className="flex items-center gap-1 bg-slate-950/80 border border-white/[0.07] p-1 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'table'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Summary Table</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Performance &amp; Trends</span>
          </button>
        </div>
      </header>

      {/* FILTER BAR */}
      <FilterBar
        values={filterValues}
        factories={officeOptions}
        onChange={handleFilterChange}
        onLookup={handleLookup}
      />

      {/* COMPACT KPI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Machines</span>
            <Cpu className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {kpiStats.machines}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {summaryRows.length} shift records
          </p>
        </div>

        <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Total Output CB</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-300 tabular-nums">
            {kpiStats.totalOutput.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            Target: {kpiStats.totalTarget.toLocaleString()}
          </p>
        </div>

        <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Avg Productivity</span>
            <Gauge className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {kpiStats.avgPrd.toFixed(1)}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                kpiStats.avgPrd >= 100
                  ? 'bg-emerald-400'
                  : kpiStats.avgPrd >= 80
                  ? 'bg-sky-400'
                  : 'bg-amber-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, kpiStats.avgPrd))}%` }}
            />
          </div>
        </div>

        <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>With Target</span>
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {kpiStats.scheduledCount}
            <span className="text-sm font-normal text-slate-500"> / {summaryRows.length}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Rows with active working target
          </p>
        </div>
      </div>

      {/* MAIN WORKSPACE */}
      {activeTab === 'table' ? (
        <div className="animate-fadeIn">
          <ButtonSummaryTable
            rows={rows}
            outputData={outputData}
            loading={loading}
            selectedDate={filterValues.workDate}
            office={filterValues.factory}
            filters={filters}
            setFilters={setFilters}
            onRowClick={handleRowClick}
            onRefresh={fetchData}
          />
        </div>
      ) : (
        <div className="space-y-5 animate-fadeIn">
          {/* Highest / Lowest */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0F1623] p-5 shadow-xl shadow-black/20">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4">
              Machine Performance (Highest / Lowest)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ButtonAchChart
                rows={summaryRows}
                outputData={outputData}
                mode="highest"
                onSelectMachine={handleRowClick}
              />
              <ButtonAchChart
                rows={summaryRows}
                outputData={outputData}
                mode="lowest"
                onSelectMachine={handleRowClick}
              />
            </div>
          </div>

          {/* Trend Section */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0F1623] p-5 space-y-4 shadow-xl shadow-black/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Productivity Report &amp; Trends
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Start</span>
                  <input
                    type="date"
                    value={trendStartDate}
                    onChange={(e) => setTrendStartDate(e.target.value)}
                    className="h-8 rounded-lg bg-slate-900 px-2.5 text-slate-100 border border-white/[0.1] focus:border-sky-500 focus:outline-none [color-scheme:dark]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">End</span>
                  <input
                    type="date"
                    value={trendEndDate}
                    onChange={(e) => setTrendEndDate(e.target.value)}
                    className="h-8 rounded-lg bg-slate-900 px-2.5 text-slate-100 border border-white/[0.1] focus:border-sky-500 focus:outline-none [color-scheme:dark]"
                  />
                </div>
                <select
                  value={trendGroupBy}
                  onChange={(e) => setTrendGroupBy(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY')}
                  className="h-8 rounded-lg bg-slate-900 px-2.5 text-slate-100 border border-white/[0.1] focus:border-sky-500 focus:outline-none"
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
                <div className="flex items-center gap-3 pl-2 border-l border-white/10">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trendShift.day}
                      onChange={(e) => setTrendShift({ ...trendShift, day: e.target.checked })}
                      className="rounded border-slate-700 bg-slate-800 accent-sky-500"
                    />
                    Day
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trendShift.night}
                      onChange={(e) => setTrendShift({ ...trendShift, night: e.target.checked })}
                      className="rounded border-slate-700 bg-slate-800 accent-sky-500"
                    />
                    Night
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trendShift.both}
                      onChange={(e) => setTrendShift({ ...trendShift, both: e.target.checked })}
                      className="rounded border-slate-700 bg-slate-800 accent-sky-500"
                    />
                    Both
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ButtonTrendChart
                rows={trendRows}
                showDay={trendShift.day}
                showNight={trendShift.night}
                showBoth={trendShift.both}
              />
              <ButtonTrend5MonthChart
                rows={trend5MonthRows}
                showDay={trendShift.day}
                showNight={trendShift.night}
                showBoth={trendShift.both}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ButtonSummary
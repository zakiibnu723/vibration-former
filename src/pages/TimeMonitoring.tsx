import { useState } from 'react'
import { Activity} from 'lucide-react'

import FilterBar from '@/components/DailyMonitoring/FilterBar'
import SummaryTable from '@/components/TimeMonitoring/SummaryTable'
import { getSummaryMonitoring, saveSummaryRemark  } from '@/features/TimeMonitoring/api/SummaryMonitoring'
import { exportSummaryMonitoringExcel } from '@/components/TimeMonitoring/utils/exportSummary'

import type { SummaryMonitoringRow } from '@/features/SummaryMonitoring/types/SummaryMonitoring'

const officeOptions = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
] 

const TimeSMVMonitoring = () => {
 
  const [filterValues, setFilterValues] = useState({
    workDate: new Date().toISOString().slice(0, 10),
    factory: 'YONGJIN 2',
  })

  // ================= DATA STATE =================
  const [rows, setRows] = useState<SummaryMonitoringRow[]>([])
  const [loading, setLoading] = useState(false)



  const [filters, setFilters] = useState<{
    CBID?: string
    machine?: string []
    minAcc?: number
  }>({})

  // ================= HANDLERS =================
  const handleFilterChange = (values: {
    workDate: string
    factory: string
  }) => {
    setFilterValues(values)
  }

  const handleLookup = async () => {
    try {
      setLoading(true)
      const data = await getSummaryMonitoring(
        filterValues.factory,
        filterValues.workDate
      )
      setRows(data)
    } catch (err) {
      console.error(err)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

 const storedUser = JSON.parse(localStorage.getItem("loggedUser") || "{}");


  const handleSaveRemark = async (row: SummaryMonitoringRow) => {
  try {
      await saveSummaryRemark(
        filterValues.factory,
        row.CBID,
        filterValues.workDate,
        row.Remark || '',
        storedUser.USER_IDXX || ''


      )
    } catch (err) {
      console.error(err)
      alert('Gagal simpan remark')
    }
  }

  const handleExport = () => {
    exportSummaryMonitoringExcel(
      rows,
      `${filterValues.factory}_DataMatchingRateFORMER_${filterValues.workDate}`
    )
  }

  // ================= RENDER =================
  return (
    <div className="space-y-6">
      {/* ===== PAGE HEADER ===== */}
      <header className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-sky-500 flex items-center justify-center shadow-md shadow-sky-900/40">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-sky-100">
            Data Matching Rate by TimeSMV
          </h1>
          <p className="text-sm text-slate-400">
            Compare manual input with vibration data by TimeSMV
          </p>
        </div>
      </header>

     <FilterBar
        values={filterValues}
        factories={officeOptions}
        onChange={handleFilterChange}
        onLookup={handleLookup}
        showExport
        onExport={handleExport}
        exportDisabled={loading || rows.length === 0}
      />


      {/* ===== TABLE ===== */}
      <SummaryTable
        rows={rows}
        loading={loading}
        filters={filters}
        setFilters={setFilters}
        onSaveRemark={handleSaveRemark}
      />
    </div>
  )
}

export default TimeSMVMonitoring

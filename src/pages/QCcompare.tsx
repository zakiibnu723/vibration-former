import { useState } from 'react'
import { BarChart2 } from 'lucide-react'

import FilterBar from '@/components/DailyMonitoring/FilterBar'
import QCCompareTable from '@/components/QCCompare/QCCompareTable'
import { getQCCompare } from '@/features/QCcompare/api/QCcompare'

import type { QCCompareRow } from '@/features/QCcompare/types/QCcompare'

const officeOptions = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
]

const QCCompare = () => {
  const [filterValues, setFilterValues] = useState({
    workDate: new Date().toISOString().slice(0, 10),
    factory: 'YONGJIN 2',
  })

  const [rows, setRows] = useState<QCCompareRow[]>([])
  const [loading, setLoading] = useState(false)

  const handleFilterChange = (values: {
    workDate: string
    factory: string
  }) => {
    setFilterValues(values)
  }

  const handleLookup = async () => {
    try {
      setLoading(true)
      const response = await getQCCompare(
        filterValues.factory,
        filterValues.workDate
      )
      setRows(response.data || [])
    } catch (err) {
      console.error(err)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-sky-500 flex items-center justify-center">
          <BarChart2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-sky-100">
            Compare QC Output
          </h1>
          <p className="text-sm text-slate-400">
            Compare Former Output vs QC Pass
          </p>
        </div>
      </header>

      {/* FILTER */}
      <FilterBar
        values={filterValues}
        factories={officeOptions}
        onChange={handleFilterChange}
        onLookup={handleLookup}
      />

      {/* TABLE */}
      <QCCompareTable rows={rows} loading={loading} filterValues={filterValues} />
    </div>
  )
}

export default QCCompare
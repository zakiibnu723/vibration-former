import { useState, useEffect } from 'react'
import { ClipboardClockIcon, ClipboardList, DockIcon, GitCompareIcon } from 'lucide-react'

import FilterBar from '@/components/FormerOutput/FilterBarFO'
import RecordingOutputTable from '@/components/FormerOutput/RecordingTable'
import DailyOutputTable from '@/components/FormerOutput/DailyOutputTable'
import CompareOutputTable from '@/components/FormerOutput/CompareTable'
import { getFormerOutputRecording } from '@/features/FormerOutput/Recording/api/RecordingOutput'
import type { FormerOutputRow } from '@/features/FormerOutput/Recording/types/RecordingOutput'
import { getDailyOutput } from '@/features/FormerOutput/DailyOutput/api/DailyOutput'
import type { DailyOutputRow } from '@/features/FormerOutput/DailyOutput/types/DailyOutput'
import {getCompareManualCb} from '@/features/FormerOutput/Compare/api/Compare'
import type {CompareRow} from '@/features/FormerOutput/Compare/types/Compare'

const officeOptions = [
  { value: 'YONGJIN 1', label: 'YONGJIN 1' },
  { value: 'YONGJIN 2', label: 'YONGJIN 2' },
  { value: 'YONGJIN 3', label: 'YONGJIN 3' },
  { value: 'YONGJIN 3-1', label: 'YONGJIN 3-1' },
]

const LOCAL_STORAGE_KEY = 'former_output_filters'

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

const FormerOutput = () => {
  const [filterValues, setFilterValues] = useState(getInitialFilters)
  const [activeTab, setActiveTab] = useState('recording'); // Pilihan: 'recording', 'daily', 'compare'
  const [rows, setRows] = useState<FormerOutputRow[]>([])
  const [rowsDaily, setRowsDaily] = useState<DailyOutputRow[]>([])
  const [rowsCompare, setRowsCompare] = useState<CompareRow[]>([])

  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const [filters, setFilters] = useState<{
    machine?: string[]
    line?: string[]
  }>({})

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filterValues))
  }, [filterValues])
  
  const handleFilterChange = (newValues: typeof filterValues) => {
    setFilterValues(newValues)
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      const response = await getFormerOutputRecording(
        filterValues.factory,
        filterValues.workDate
      )

      setRows(response?.data || [])
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.error(err)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  const fetchDataDaily = async () => {
    try {
      setLoading(true)
      const response = await getDailyOutput(
        filterValues.factory,
        filterValues.workDate
      )

      setRowsDaily(response?.data || [])
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.error(err)
      setRowsDaily([])
    } finally {
      setLoading(false)
    }
  }
  
  const fetchDataCompare = async () => {
    try {
      setLoading(true)
      const response = await getCompareManualCb(
        filterValues.factory,
        filterValues.workDate,
        filterValues.factory,
        'ALL'
      )

      setRowsCompare(response?.data || [])
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (err) {
      console.error(err)
      setRowsCompare([])
    } finally {
      setLoading(false)
    }
  }

  const handleLookup = () => {
    fetchData()
    fetchDataDaily()
    fetchDataCompare()
  }

  useEffect(() => {
    fetchData()
  }, []) 

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* HEADER */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0F1623] border border-white/[0.07] rounded-2xl p-4 sm:p-5 shadow-xl shadow-black/20">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/10 border border-sky-500/30 flex items-center justify-center shadow-inner">
            <ClipboardList className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Former Output Manual
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Detail output produksi per line, mesin, operator &amp; komparasi CB vs Manual
              {lastUpdated && (
                <span className="text-slate-500"> · Updated {lastUpdated}</span>
              )}
            </p>
          </div>
        </div>

        {/* Segmented Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 border border-white/[0.07] p-1 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('recording')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
              activeTab === 'recording'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <ClipboardClockIcon className="w-3.5 h-3.5" />
            <span>Recording Output</span>
            {rows.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                activeTab === 'recording' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/[0.08] text-slate-300'
              }`}>
                {rows.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
              activeTab === 'daily'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <DockIcon className="w-3.5 h-3.5" />
            <span>Daily Output</span>
            {rowsDaily.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                activeTab === 'daily' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/[0.08] text-slate-300'
              }`}>
                {rowsDaily.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
              activeTab === 'compare'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <GitCompareIcon className="w-3.5 h-3.5" />
            <span>Compare CB &amp; Manual</span>
            {rowsCompare.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                activeTab === 'compare' ? 'bg-slate-950/20 text-slate-950' : 'bg-white/[0.08] text-slate-300'
              }`}>
                {rowsCompare.length}
              </span>
            )}
          </button>
        </div>
      </header>

      <FilterBar
        values={filterValues}
        factories={officeOptions}
        onChange={handleFilterChange}
        onLookup={handleLookup}
      />

      {/* Konten Isi Tab */}
      <div className="border border-white/[0.07] bg-[#0F1623] rounded-2xl overflow-hidden shadow-xl shadow-black/20 p-4">
        {activeTab === 'recording' && (
          <div className="animate-fadeIn">
            <RecordingOutputTable
              rows={rows}
              setRows={setRows}
              loading={loading}
              selectedDate={filterValues.workDate}
              office={filterValues.factory}
              filters={filters}
              setFilters={setFilters}
              onRefresh={fetchData}
            />
          </div>
        )}

        {activeTab === 'daily' && (
          <div className="animate-fadeIn">
            <DailyOutputTable
              rows={rowsDaily}
              setRows={setRowsDaily}
              loading={loading}
              selectedDate={filterValues.workDate}
              office={filterValues.factory}
              filters={filters}
              setFilters={setFilters}
              onRefresh={fetchData}
            />
          </div>
        )}

        {activeTab === 'compare' && (
          <div className="animate-fadeIn">
            <CompareOutputTable
              rows={rowsCompare}
              loading={loading}
              selectedDate={filterValues.workDate}
              office={filterValues.factory}
              filters={filters}
              setFilters={setFilters}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default FormerOutput

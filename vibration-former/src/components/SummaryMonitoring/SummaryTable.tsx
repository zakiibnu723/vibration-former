import type { SummaryMonitoringRow } from '@/features/SummaryMonitoring/types/SummaryMonitoring'
import { useEffect, useState } from 'react'
import Select from 'react-select'


type Props = {
  rows: SummaryMonitoringRow[]
  loading: boolean
  filters: {
    CBID?: string
    machine?: string []
    minAcc?: number
  }
  setFilters: React.Dispatch<React.SetStateAction<any>>
  onSaveRemark: (row: SummaryMonitoringRow) => void
}

const getSummaryAccClass = (acc: number) => {
  if (acc >= 80) return 'bg-emerald-500/20 text-emerald-300'
  if (acc >= 20) return 'bg-yellow-500/20 text-yellow-300'
  if (acc > 0) return 'bg-orange-500/20 text-orange-300'
  return 'bg-red-500/25 text-red-300'
}

const SummaryTable = ({
  rows,
  loading,
  filters,
  setFilters,
  onSaveRemark,
}: Props) => {

  
  const [localRows, setLocalRows] = useState<SummaryMonitoringRow[]>([])

useEffect(() => {
  setLocalRows(rows)
}, [rows])

 const filteredLocalRows = localRows.filter((r) => {
  if (filters.CBID && !String(r.CBID).includes(filters.CBID)) return false

  if (
    filters.machine &&
    filters.machine.length > 0 &&
    !filters.machine.includes(r.machine_name)
  ) {
    return false
  }

  if (filters.minAcc !== undefined && r.AkurasiSummary < filters.minAcc)
    return false

  return true
})


  const machineOptions = Array.from(
    new Set(rows.map((r) => r.machine_name))
  )

  const machineSelectOptions = machineOptions.map((m) => ({
  value: m,
  label: m,
  }))

  const selectStyles = {
  control: (base: any) => ({
    ...base,
    backgroundColor: '#1e293b', // slate-800
    borderColor: '#334155',     // slate-700
    minHeight: '32px',
    boxShadow: 'none',
  }),
  menu: (base: any) => ({
    ...base,
    backgroundColor: '#020617', // slate-950
    zIndex: 9999,
  }),
  option: (base: any, state: any) => ({
    ...base,
    backgroundColor: state.isFocused ? '#1e293b' : '#020617',
    color: 'white',
    cursor: 'pointer',
  }),
  singleValue: (base: any) => ({
    ...base,
    color: 'white',
  }),
  multiValue: (base: any) => ({
    ...base,
    backgroundColor: '#334155',
  }),
  multiValueLabel: (base: any) => ({
    ...base,
    color: 'white',
  }),
  input: (base: any) => ({
    ...base,
    color: 'white',
  }),
}

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex gap-4">
        {/* FILTER CBID */}
        <input
          placeholder="Filter CBID"
          value={filters.CBID || ''}
          onChange={(e) =>
            setFilters((f: any) => ({ ...f, CBID: e.target.value }))
          }
          className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm text-white"
        />

    <div className="min-w-[260px]">
          <Select
           styles={selectStyles}
            isMulti
            isClearable
            placeholder="Select machine..."
            options={machineSelectOptions}
            value={machineSelectOptions.filter((o) =>
              filters.machine?.includes(o.value)
            )}
            onChange={(selected) =>
              setFilters((f: any) => ({
                ...f,
                machine: selected
                  ? selected.map((s: any) => s.value)
                  : undefined,
              }))
            }
          />
       </div>


        {/* FILTER MIN ACC */}
        <select
          value={filters.minAcc ?? ''}
          onChange={(e) =>
            setFilters((f: any) => ({
              ...f,
              minAcc: e.target.value
                ? Number(e.target.value)
                : undefined,
            }))
          }
          className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-sm text-white"
        >
          <option value="">Min ACC</option>
          <option value={80}>≥ 80%</option>
          <option value={60}>≥ 60%</option>
          <option value={40}>≥ 40%</option>
          <option value={20}>≥ 20%</option>
        </select>
      </div>

      <div className="max-h-[calc(100vh-280px)] overflow-auto">


 <table className="w-full text-sm border-separate border-spacing-0">


  <thead className="sticky top-0 z-40">

      {/* ===== LEVEL 1 ===== */}
      <tr className="bg-slate-800 text-slate-200">
        <th
          rowSpan={2}
          className="w-[70px] min-w-[70px]
                    px-3 py-2
                    sticky top-0 left-0 z-50 bg-slate-800"
        >
          CBID
        </th>

        <th
          rowSpan={2}
          className="w-[80px] min-w-[80px]
                    px-3 py-2
                    sticky top-0 left-[50px] z-50 bg-slate-800"
        >
          MACHINE
        </th>

        <th colSpan={12} className="px-3 py-2 border border-slate-700 text-center">
          DAY SHIFT
        </th>

        <th colSpan={12} className="px-3 py-2 border border-slate-700 text-center">
          NIGHT SHIFT
        </th>

        <th colSpan={5} className="px-3 py-2 border border-slate-700 text-center">
          SUMMARY
        </th>
      </tr>

      <tr className="bg-slate-700 text-slate-300 text-xs">
        {/* DAY */}
        <th className="px-2 py-2 border border-slate-700">NIK</th>
        <th className="px-2 py-2 border border-slate-700">NAME</th>
        <th className="px-2 py-2 border border-slate-700">BUYER</th>
        <th className="px-2 py-2 border border-slate-700">STYLE</th>
        <th className="px-2 py-2 border border-slate-700">PART</th>
        <th className="px-2 py-2 border border-slate-700">MANUAL</th>
        <th className="px-2 py-2 border border-slate-700">ACRYLIC</th>
        <th className="px-2 py-2 border border-slate-700">VIB</th>
        <th className="px-2 py-2 border border-slate-700">QTY MANUAL</th>
        <th className="px-2 py-2 border border-slate-700">QTY PANEL</th>
        <th className="px-2 py-2 border border-slate-700">DIFF</th>
        <th className="px-2 py-2 border border-slate-700">ACC %</th>

        {/* NIGHT */}
        <th className="px-2 py-2 border border-slate-700">NIK</th>
        <th className="px-2 py-2 border border-slate-700">NAME</th>
        <th className="px-2 py-2 border border-slate-700">BUYER</th>
        <th className="px-2 py-2 border border-slate-700">STYLE</th>
        <th className="px-2 py-2 border border-slate-700">PART</th>
        <th className="px-2 py-2 border border-slate-700">MANUAL</th>
        <th className="px-2 py-2 border border-slate-700">ACRYLIC</th>
        <th className="px-2 py-2 border border-slate-700">VIB</th>
        <th className="px-2 py-2 border border-slate-700">TOTAL MANUAL</th>
        <th className="px-2 py-2 border border-slate-700">QTY PANEL</th>
        <th className="px-2 py-2 border border-slate-700">DIFF</th>
        <th className="px-2 py-2 border border-slate-700">ACC %</th>

        {/* SUMMARY */}
        <th className="px-2 py-2 border border-slate-700">VIB</th>
        <th className="px-2 py-2 border border-slate-700">QTY PANEL</th>
        <th className="px-2 py-2 border border-slate-700">DIFF</th>
        <th className="px-2 py-2 border border-slate-700">ACC %</th>
        <th className="w-[260px] min-w-[260px] px-2 py-2 border border-slate-700">
  REMARK
</th>

      </tr>
    </thead>
        <tbody>
  {loading && (
    <tr>
      <td colSpan={27} className="py-6 text-center text-slate-400">
        Loading data...
      </td>
    </tr>
  )}

  {!loading && filteredLocalRows.length === 0 && (

    <tr>
      <td colSpan={27} className="py-6 text-center text-slate-400">
        No data available for selected filter.
      </td>
    </tr>
  )}

  {!loading &&
    filteredLocalRows.map((r) => (
      <tr
        key={r.CBID}
        className="border-t border-slate-800 hover:bg-slate-800/40"
      >

      <td
        className="w-[70px] min-w-[70px]
                  px-3 py-2
                  sticky left-0 z-20 bg-slate-900"
      >
        {r.CBID}
      </td>


      <td
        className="w-[80px] min-w-[80px]
                  px-3 py-2 border border-slate-800
                  sticky left-[50px] z-20 bg-slate-900
                  shadow-[4px_0_6px_-2px_rgba(0,0,0,0.6)]"
      >
        {r.machine_name}
      </td>



        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_NIK || '-'}
        </td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_NAME || '-'}
        </td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_BUYER || '-'}
        </td>

        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_STYLE || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_PART || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_MANUAL || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSS_SET_ACRYLIC || '-'}</td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSS_Vibration}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSS_QtyManual}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSS_QtyPanel}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.difTSSVibration}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.AkurasiTSSVibration}%
        </td>

        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_NIK || '-'}
        </td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_NAME || '-'}
        </td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_BUYER || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_STYLE || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_PART || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_MANUAL || '-'}</td>
        <td className="px-2 py-2 border border-slate-800 text-xs">
          {r.TSM_SET_ACRYLIC || '-'}</td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSM_Vibration}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSM_QtyManual}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TSM_QtyPanel}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.difTSMVibration}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.AkurasiTSMVibration}%
        </td>

        {/* ===== SUMMARY ===== */}
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TOTAL_VIB}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.TOTAL_MANUAL}
        </td>
        <td className="px-2 py-2 text-center border border-slate-800">
          {r.difSummary}
        </td>
        <td
          className={`px-2 py-2 text-center border border-slate-800 font-semibold ${getSummaryAccClass(
            r.AkurasiSummary
          )}`}
        >
          {r.AkurasiSummary}%
        </td>
        <td className="w-[260px] min-w-[260px] px-2 py-2 border border-slate-800">
        <input
          value={r.Remark || ''}
          onChange={(e) => {
            const value = e.target.value
            setLocalRows((prev) =>
              prev.map((row) =>
                row.CBID === r.CBID ? { ...row, Remark: value } : row
              )
            )
          }}
          onBlur={() => onSaveRemark(r)}
          className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
          placeholder="Input remark"
        />
      </td>


      </tr>
    ))}
</tbody>

        </table>
      </div>
    </div>
  )
}

export default SummaryTable

import type React from 'react'
import { useEffect, useState } from 'react'
import { ArrowLeft, Users } from 'lucide-react'


import HourlyOutputChart
  from '@/components/DailyMonitoring/HourlyOutputChart'
import MetricsSummarySection
  from '@/components/DailyMonitoring/MetricsSummarySection'

import HourlyProductionSplit
  from '@/components/DailyMonitoring/HourlyProductionSplit'


import type { MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'
import { getOperatorHistory } from '@/features/HistoricalMonitoring/api/HistoricalOperator'
import { getVibrationHourlyHistory } from '@/features/HistoricalMonitoring/api/getVibrationHourlyHistorical'
import type { HourlySlot } 
from '@/components/DailyMonitoring/HourlyProductionSection'


interface Props {
  machine: MachineSummary
  startDate: string
  endDate: string
  officeCode: string
  onBack: () => void
}

const MachineDetailHistoryView: React.FC<Props> = ({
  machine,
  startDate,
  endDate,
  officeCode,
  onBack,
}) => {
    const [hourlySlots, setHourlySlots] = useState<HourlySlot[]>([])
  const [operators, setOperators] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

 useEffect(() => {
  const loadDetail = async () => {
    try {
      setLoading(true)

      const [hourly, operatorList] = await Promise.all([
        getVibrationHourlyHistory(
          officeCode,
          startDate,
          endDate,
          machine.id
        ),
        getOperatorHistory(
          officeCode,
          machine.machineName,
          startDate,
          endDate
        ),
      ])

const DAY_HOURS   = [7, 8, 9, 10, 11, 13, 14, 15, 16, 17]
const NIGHT_HOURS = [19, 20, 21, 22, 23, 1, 2, 3, 4, 5]

const ALL_HOURS = [...DAY_HOURS, ...NIGHT_HOURS]

// ================================
// INIT SEMUA JAM = 0
// ================================
const hourMap: Record<string, number> = {}

ALL_HOURS.forEach((h) => {
  const label = `${h.toString().padStart(2, '0')}:00`
  hourMap[label] = 0
})

// ================================
// ISI DARI API
// ================================
hourly.forEach((row: any) => {
  if (!row.JAM) return

  const hour = parseInt(row.JAM.split(':')[0], 10)
  if (isNaN(hour)) return

  // hanya ambil jam yang memang dipakai
  if (!ALL_HOURS.includes(hour)) return

  const label = `${hour.toString().padStart(2, '0')}:00`
  hourMap[label] += Number(row.QTY_VIBRASI ?? 0)
})

// ================================
// SORT: DAY dulu, NIGHT lintas hari
// ================================
const mappedSlots: HourlySlot[] = Object.entries(hourMap)
  .map(([label, value]) => ({ label, value }))
  .sort((a, b) => {
    const ha = parseInt(a.label.split(':')[0], 10)
    const hb = parseInt(b.label.split(':')[0], 10)

    // night (01–05) dianggap +24 biar urut setelah 23
    const va = ha < 6 ? ha + 24 : ha
    const vb = hb < 6 ? hb + 24 : hb

    return va - vb
  })

setHourlySlots(mappedSlots)
      setOperators(operatorList)

    } catch (err: any) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  loadDetail()
}, [machine, startDate, endDate, officeCode])

const totalTarget =
  machine.dayTarget + machine.nightTarget

const totalOutput =
  machine.dayQtyVibration + machine.nightQtyVibration

const operationRate =
  totalTarget > 0
    ? (totalOutput / totalTarget) * 100
    : 0

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="flex items-center gap-4">
       <button
                 type="button"
                 onClick={onBack}
                 className="inline-flex items-center gap-1 rounded-lg bg-slate-900/70 px-3 py-1.5 text-xs text-slate-200 border border-slate-700 hover:bg-slate-800"
               >
                 <ArrowLeft className="w-4 h-4" />
                 Back
               </button>

        <div>
          <h1 className="text-xl font-semibold text-slate-100">
            {machine.machineName} Details
          </h1>
          <p className="text-sm text-slate-400">
            {startDate} ~ {endDate}
          </p>
        </div>
      </header>
{loading && (
  <div className="text-center text-slate-400 py-10">
    Loading detail...
  </div>
)}

     {/* HOURLY & SUMMARY */}
<div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
  {/* LEFT: DAY + NIGHT HOURLY & SUMMARY */}
  <div className="xl:col-span-2">
    <HourlyProductionSplit
      workDate={startDate} 
      slots={hourlySlots}
      dayTarget={machine.dayTarget}
      nightTarget={machine.nightTarget}
      dayOutput={machine.dayQtyVibration}
      nightOutput={machine.nightQtyVibration}
      isToday={false}          // historical
      realtimeTarget={null}
      realtimeShift="-"
    />
  </div>
<div className="space-y-6">
  <MetricsSummarySection
    totalTarget={totalTarget}
    totalOutput={totalOutput}
    operationRate={operationRate}
  />

  <HourlyOutputChart
    slots={hourlySlots}
    dayOutput={machine.dayQtyVibration}
    nightOutput={machine.nightQtyVibration}
  />
</div>

</div>


      {/* OPERATOR HISTORY */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70">
        <header className="flex items-center gap-2 px-5 py-3 border-b border-slate-800">
          <Users className="w-4 h-4 text-slate-300" />
          <h2 className="text-sm font-semibold text-slate-100">
            Operator History
          </h2>
        </header>

        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-slate-400 border-b border-slate-800">
              <th className="px-4 py-2 text-left">Date</th>
              <th className="px-4 py-2 text-center">Shift</th>
              <th className="px-4 py-2 text-left">NIK</th>
                <th className="px-4 py-2 text-left">OPERATOR</th>
              
            </tr>
          </thead>
          <tbody>
            {operators.map((op, idx) => (
              <tr
                key={idx}
                className={idx % 2 === 0 ? 'bg-slate-900/40' : 'bg-slate-950/20'}
              >
                <td className="px-4 py-2 text-slate-100">
                  {op.Col_WorkDate}
                </td>
                <td className="px-4 py-2 text-center text-slate-100">
                  {op.ShiftKerja}
                </td>
                 <td className="px-4 py-2 text-slate-100">
                  {op.EMPL_NMBR}
                </td>
                <td className="px-4 py-2 text-slate-100">
                  {op.OPR_NAME}
                </td>
                
              </tr>
            ))}

            {operators.length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-6 text-center text-slate-500"
                >
                  No operator data found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}

export default MachineDetailHistoryView

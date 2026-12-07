// src/components/DailyMonitoring/MachineDetailView.tsx
import type React from 'react'
import { useEffect, useState } from 'react'
import { ArrowLeft, Activity } from 'lucide-react'
import { BASE_API_URL2 } from '@/config/api'
import type { MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'
import type { MachineOperatorDetail } from '@/features/DailyMonitoring/types/DailyMonitoring'
import HourlyOutputChart from "./HourlyOutputChart"
import MachineStatusCard from './MachineStatusCard'
import MetricsSummarySection from './MetricsSummarySection'
import type { HourlySlot } from './HourlyProductionSection'
import HourlyProductionSplit from './HourlyProductionSplit'
import { getMachineDetailInfo } from '@/features/DailyMonitoring/api/MachineDetail'
import { calculateRuntimeMinutesFromHourly, getEffectiveMinutes } from './utils/runtimeCalculator'
import { calculateRealtimeTargetByRuntime } from "./calculateRealtimeTarget"

interface MachineDetailViewProps {
  machine: MachineSummary
  workDate: string
  factory: string
  factory2: string
  officeCode: string
  onBack: () => void
  source?: "vibration" | "button"
}

const MachineDetailView: React.FC<MachineDetailViewProps> = ({
  machine,
  workDate,
  factory,
  //factory2,
  officeCode,
  onBack,
  source = "vibration"
}) => {

 // const effectiveFactory2 = factory === 'yongjin 3' ? '' : factory2

  // STATES ⬇
  //const [operators, setOperators] = useState<OperatorInfo[]>([])
  //const [loadingOperators, setLoadingOperators] = useState(false)
  const [operatorError] = useState<string | null>(null)

  const [hourlySlots, setHourlySlots] = useState<HourlySlot[]>([])
  const [loadingHourly, setLoadingHourly] = useState(false)
  const [hourlyError, setHourlyError] = useState<string | null>(null)

  const [machineStatus, setMachineStatus] = useState<string | null>(null)
  const [lastButton, setLastButton] = useState<string | null>(null)
  const [lastVibration, setLastVibration] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const [lastPing, setLastPing] = useState<string | null>(null)
  const [machineInfo, setMachineInfo] = useState<MachineOperatorDetail[]>([])
  const [actualWH, setActualWH] = useState<{
    siang: number
    malam: number
  } | null>(null)

  const loadMachineInfo = async () => {

    try {

      const data = await getMachineDetailInfo(
        officeCode,
        workDate,
        machine.machineName
      )

      if (Array.isArray(data)) {
        setMachineInfo(data)
      }

    } catch (err) {
      console.error(err)
    }

  }
  const loadMachineStatus = async (controller: AbortController) => {

    // ⬇ Tambahkan ini
    if (!isToday) {
      setMachineStatus(null)
      setLastButton(null)
      setLastVibration(null)
      setLastPing(null)
      return
    }

    try {
      const params = new URLSearchParams({
        OfficeCode: officeCode
      })

      const url = `${BASE_API_URL2}/GetCBCVibFormerStatus?${params}`

      const res = await fetch(url, { signal: controller.signal })
      const data = await res.json()

      const row = data.find(
        (r: any) => r.Machine_Name === machine.machineName
      )

      if (!row) return

      setLastButton(row.LAST_BUTTON ?? null)
      setLastVibration(row.LAST_VIBRATION ?? null)
      setLastPing(row.LAST_PING ?? null)

      const status =
        source === "button"
          ? row.STATUS_BUTTON
          : row.STATUS_VIBRATION

      setMachineStatus(status)

    } catch (err) {
      console.error(err)
    }
  }

  // ========================================================================================
  // LOADER FUNCTIONS — BISA DIPANGGIL DARI AUTO-REFRESH
  // ========================================================================================

  

  const loadActualWorkingHour = async (controller: AbortController) => {
  try {
    const params = new URLSearchParams({
    Factory: factory.toUpperCase(),
    OfficeCode: officeCode.toUpperCase(),
    WorkDate: workDate,
    LineName: machine.machineName.trim(),
    })

    const url = `${BASE_API_URL2}/GetActualWorkingHour?${params.toString()}`
    const res = await fetch(url, { signal: controller.signal })
    const data = await res.json()

    if (!Array.isArray(data) || !data[0]) return

    setActualWH({
      siang: Number(data[0].ActualWorkingHourSiang ?? 0),
      malam: Number(data[0].ActualWorkingHourMalam ?? 0),
    })
  } catch {
    // silent
  }
}


  const loadHourly = async (controller: AbortController) => {
    try {
      setLoadingHourly(true)
      setHourlyError(null)

      const params = new URLSearchParams({
        OfficeCode: officeCode,
        startDate: workDate,
        endDate: workDate,
        cbid: machine.machineName,
      })

      const url = `${BASE_API_URL2}/GetVibrationHourly?${params.toString()}`
      const res = await fetch(url, { signal: controller.signal })
      const data = await res.json()

      if (!Array.isArray(data)) throw new Error(data.error || 'Invalid hourly data')

      const tsi = data.find(r => r.JAM === 'TSI')
      const tsm = data.find(r => r.JAM === 'TSM')

      setShiftSummary({
        dayOutput: Number(
          source === "button" ? tsi?.QTY_BUTTON : tsi?.QTY_VIBRASI
        ) || 0,
        nightOutput: Number(
          source === "button" ? tsm?.QTY_BUTTON : tsm?.QTY_VIBRASI
        ) || 0,
      })

      const slots = data
        .filter(r => !['TSI', 'TSM', 'TOT'].includes(r.JAM))
        .sort((a, b) => a.SortOrder - b.SortOrder)
        .map(r => ({
          label: r.JAM,
          value: Number(
            source === "button"
              ? r.QTY_BUTTON
              : r.QTY_VIBRASI
          ) || 0
        }))

      setHourlySlots(slots)
    } catch (err: any) {
      if (err.name !== 'AbortError') setHourlyError(err.message)
    } finally {
      setLoadingHourly(false)
    }
  }

  const loadAll = async (controller: AbortController) => {
    await Promise.all([
      loadHourly(controller),
      loadActualWorkingHour(controller),
      loadMachineStatus(controller),
      loadMachineInfo()
    ])

    setLastUpdated(new Date().toLocaleTimeString())
  }


  const rateSiangPerMinute =
  actualWH?.siang && actualWH.siang > 0
    ? machine.dayTarget / (actualWH.siang * 60)
    : 0

 const rateMalamPerMinute =
  actualWH?.malam && actualWH.malam > 0
    ? machine.nightTarget / (actualWH.malam * 60)
    : 0

  const isToday =
    new Date(workDate).toDateString() === new Date().toDateString()
  const now = new Date()
  const currentHour = now.getHours()

  const isDayShift = currentHour >= 7 && currentHour < 19
  const parseHour = (label: string) => parseInt(label.split(":")[0], 10)

  const daySlots = hourlySlots.filter(s => {
    const h = parseHour(s.label)
    return h >= 7 && h <= 17
  })

  const nightSlots = hourlySlots.filter(s => {
    const h = parseHour(s.label)
    return h >= 19 || h <= 5
  })


  const [shiftSummary, setShiftSummary] = useState<{
    dayOutput: number
    nightOutput: number
  } | null>(null)

useEffect(() => {
    const controller = new AbortController()
    loadAll(controller)
    return () => controller.abort()
  }, [machine.machineName, workDate])



   useEffect(() => {
    const controller = new AbortController()

    const interval = setInterval(() => {
      console.log("Auto refresh 60 detik berjalan...")
      loadAll(controller)
    }, 60000)

    return () => {
      clearInterval(interval)
      controller.abort()
    }
  }, [machine.machineName, workDate])



   //const totalOutput = machine.dayQtyVibration + machine.nightQtyVibration
  //const totalTarget = machine.dayTarget + machine.nightTarget

 // const operationRate =
    //totalTarget > 0 ? (totalOutput / totalTarget) * 100 : 0


  const shiftSlots = isDayShift ? daySlots : nightSlots

 const runtimeMinutes =
  isToday
    ? calculateRuntimeMinutesFromHourly(
        shiftSlots,
        new Date(),
        workDate,
        isDayShift ? "SIANG" : "MALAM"
      )
    : 0


if (isToday) {
  console.table(
    shiftSlots.map(s => {
      const hour = parseInt(s.label.split(":")[0], 10)

      let dihitung = 0
      if (s.value > 0) {
        if (hour < currentHour) {
          //dihitung = 60
          dihitung = getEffectiveMinutes(
            hour,
            new Date(workDate).getDay() === 5,
            isDayShift ? "SIANG" : "MALAM"
          )
        } else if (hour === currentHour) {
          dihitung = new Date().getMinutes()
        }
      }

      return {
        time: s.label,
        value: s.value,
        count_minutes: dihitung,
      }
    })
  )

  console.log("=== ACTUAL WORKING HOUR ===")
  console.log("WH Day (hours):", actualWH?.siang)
  console.log("WH Night (hours):", actualWH?.malam)

  console.log("=== RUNTIME & RATE ===")
  console.log("runtimeMinutes:", runtimeMinutes)
  console.log(
    "ratePerMinute:",
    isDayShift ? rateSiangPerMinute : rateMalamPerMinute
  )

  console.log(
    "expectedRealtime:",
    runtimeMinutes *
      (isDayShift ? rateSiangPerMinute : rateMalamPerMinute)
  )
}
// === END DEBUG ===


 const rt: {
  shift: "SIANG" | "MALAM" | "-"
  realtimeTarget: number | null
} = isToday
  ? calculateRealtimeTargetByRuntime({
      runtimeMinutes,
      ratePerMinute: isDayShift ? rateSiangPerMinute : rateMalamPerMinute,
      maxTarget: isDayShift ? machine.dayTarget : machine.nightTarget,
      shift: isDayShift ? "SIANG" : "MALAM",
    })
  : { shift: "-", realtimeTarget: null }


  const realtimeTarget = rt.realtimeTarget
  const realtimeShift = rt.shift

  let dailyEffectiveTarget = 0

if (realtimeShift === "SIANG") {
  // masih siang → daily summary ikut realtime siang
  dailyEffectiveTarget = realtimeTarget ?? machine.dayTarget
} 
else if (realtimeShift === "MALAM") {
  // malam → day full + realtime malam
  dailyEffectiveTarget =
    machine.dayTarget + (realtimeTarget ?? 0)
} 
else {
  // fallback (bukan hari ini)
  dailyEffectiveTarget =
    machine.dayTarget + machine.nightTarget
}

const totalOutput =
  source === "button"
    ? (shiftSummary?.dayOutput ?? 0) + (shiftSummary?.nightOutput ?? 0)
    : machine.dayQtyVibration + machine.nightQtyVibration

const dailyOperationRate =
  dailyEffectiveTarget > 0
    ? (totalOutput / dailyEffectiveTarget) * 100
    : 0


  



 
  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <header className="flex items-center justify-between gap-4">

        {/* LEFT SIDE */}
        <div className="flex items-center gap-4">

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900/70 px-3 py-1.5 text-xs text-slate-200 border border-slate-700 hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-3">

            <div className="h-10 w-10 rounded-xl bg-sky-500 flex items-center justify-center shadow-md shadow-sky-900/40">
              <Activity className="w-6 h-6 text-white" />
            </div>

            <div>
              <h1 className="text-lg font-semibold text-sky-100">
                {machine.machineName} – Detail
              </h1>

              
            </div>

          </div> {/* ⬅ ini yang sebelumnya hilang */}

        </div>

        {/* RIGHT SIDE */}
        {lastUpdated && (
          <div className="text-right space-y-1">
            <div className="flex items-center gap-2 justify-end">
              <span className="h-2 w-2 bg-emerald-400 rounded-full animate-pulse"></span>
              <span className="text-emerald-400 text-xs font-medium">
                LIVE
              </span>
            </div>

            <div className="text-xs text-slate-400">
              Last updated: {lastUpdated}
            </div>
          </div>
        )}

      </header>
      {/* MAIN LAYOUT */}
      <section className="grid gap-6 grid-cols-1 xl:grid-cols-2">

        {/* LEFT SECTION */}
        <div>
          {loadingHourly ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-sm text-slate-300">
              Loading hourly production...
            </div>
          ) : (
           <HourlyProductionSplit
            slots={hourlySlots}
            dayTarget={machine.dayTarget}
            nightTarget={machine.nightTarget}
            dayOutput={shiftSummary?.dayOutput ?? 0}
            nightOutput={shiftSummary?.nightOutput ?? 0}
            isToday={isToday}
           realtimeTarget={realtimeTarget}
            realtimeShift={realtimeShift}
            workDate={workDate}

          />

          )}

          {hourlyError && (
            <p className="text-xs text-red-400">{hourlyError}</p>
          )}
        </div>



        {/* RIGHT SECTION */}
        <div className="space-y-6">
          
          <MetricsSummarySection
            totalTarget={dailyEffectiveTarget}
            totalOutput={totalOutput}
            operationRate={dailyOperationRate}
          />


          <HourlyOutputChart
            slots={hourlySlots}
            dayOutput={machine.dayQtyVibration}
            nightOutput={machine.nightQtyVibration}
          />
        </div>

      </section>

      {/* MACHINE STATUS CARD */}
      {isToday && (
        <MachineStatusCard
          status={machineStatus}
          lastButton={lastButton}
          lastVibration={lastVibration}
          lastPing={lastPing}
          source={source}
        />
      )}





      {/* OPERATOR TABLE */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-4 space-y-3">

        <header className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Operator Details</h2>
            <p className="text-xs text-slate-400">List of operators assigned to this machine</p>
          </div>

          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            {machineInfo.length} Row
          </span>
        </header>

        {operatorError && (
          <p className="text-xs text-red-400">{operatorError}</p>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
            <tr className="bg-slate-900/90 text-xs uppercase tracking-wide text-slate-400 border-b border-slate-800">

            <th className="px-3 py-2 text-left">Line</th>
            <th className="px-3 py-2 text-left">NIK</th>
            <th className="px-3 py-2 text-left">Operator Name</th>
            <th className="px-3 py-2 text-center">Shift</th>
            <th className="px-3 py-2 text-left">Style</th>
            <th className="px-3 py-2 text-left">Part</th>
            <th className="px-3 py-2 text-center">Workday</th>

            </tr>
            </thead>

           <tbody>

{machineInfo.map((row, idx) => (

<tr
key={`${row.NIK}-${row.Part}-${idx}`}
className={idx % 2 === 0 ? "bg-slate-950/40" : "bg-slate-900/40"}
>

<td className="px-3 py-2 text-slate-100">
{row.Col_Line}
</td>

<td className="px-3 py-2 text-slate-100">
{row.NIK}
</td>

<td className="px-3 py-2 text-slate-100">
{row.OPERATOR_NAME}
</td>

<td className="px-3 py-2 text-center">
{row.SHIFT === "SIANG" ? "Shift Siang" : "Shift Malam"}
</td>

<td className="px-3 py-2 text-slate-100">
{row.STYLE}
</td>

<td className="px-3 py-2 text-slate-100">
{row.Part.replaceAll("::"," :: ")}
</td>

<td className="px-3 py-2 text-center text-slate-100">
{row.WORKDAY}
</td>

</tr>

))}

{machineInfo.length === 0 && (

<tr>
<td colSpan={7} className="px-3 py-6 text-center text-slate-500 text-sm">
No operator data found.
</td>
</tr>

)}

</tbody>
          </table>
        </div>

      </section>

    </div>
  )
}

export default MachineDetailView
